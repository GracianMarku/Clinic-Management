using AutoMapper;
using Clinic_Management.DTOs.Visit;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;

using Clinic_Management.Auth;
using Clinic_Management.Enums;
using Microsoft.AspNetCore.Identity;

namespace Clinic_Management.Services.Implementations
{
    public class VisitService : IVisitService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;
        private readonly ClinicalAccess _access;
        private readonly UserManager<AppUser> _users;

        public VisitService(IUnitOfWork uow, IMapper mapper, ClinicalAccess access, UserManager<AppUser> users)
        {
            _uow = uow;
            _mapper = mapper;
            _access = access;
            _users = users;
        }

        public async Task<IEnumerable<ReadVisitDto>> GetAllAsync(CancellationToken ct = default)
        {
            var visits = await _uow.Visits.GetAllAsync(ct);
            return _mapper.Map<IEnumerable<ReadVisitDto>>(visits);
        }

        public async Task<ReadVisitDto> GetByIdAsync(int id,  CancellationToken ct = default)
        {
            var visit = await _uow.Visits.GetByIdAsync(id, ct);

            if(visit == null)
            {
                throw new KeyNotFoundException($"Visit with id {id} not found");
            }

            return _mapper.Map<ReadVisitDto>(visit);
        }

        public async Task<ReadVisitDto> CreateAsync(CreateVisitDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var visit = _mapper.Map<Visit>(dto);
            if (dto.AppointmentId is int appointmentId)
            {
                var appointment = await GetAppointmentAsync(appointmentId, ct);
                if (appointment.Status != AppointmentStatus.CheckedIn)
                    throw new RequestConflictException("The appointment must be checked in before creating a visit.");
                if (appointment.Visit != null)
                    throw new RequestConflictException("Appointment already has a visit.");
                if ((dto.PatientId.HasValue && dto.PatientId != appointment.PatientId) ||
                    (dto.DoctorId != null && !string.Equals(dto.DoctorId, appointment.DoctorId, StringComparison.Ordinal)))
                    throw new RequestConflictException("The patient and doctor must match the appointment.");

                visit.PatientId = appointment.PatientId;
                visit.DoctorId = await ResolveDoctorAsync(appointment.DoctorId);
                if (visit.Status == VisitStatus.Completed)
                    appointment.Status = AppointmentStatus.Completed;
            }
            else
            {
                if (dto.PatientId is not int patientId)
                    throw new RequestValidationException("PatientId is required without an appointment.");
                await _access.RequirePatientAsync(patientId, ct);
                visit.PatientId = patientId;
                visit.DoctorId = await ResolveDoctorAsync(dto.DoctorId);
            }

            await _uow.Visits.CreateAsync(visit, ct);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return _mapper.Map<ReadVisitDto>(visit);
        }

        public async Task<ReadVisitDto> UpdateAsync(int id, UpdateVisitDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var visit = await _uow.Visits.GetByIdAsync(id, ct);

            if(visit == null)
            {
                throw new KeyNotFoundException($"Visit with id {id} not found");
            }

            _access.RequireVisitOwner(visit);
            if (visit.AppointmentId != dto.AppointmentId)
                throw new RequestConflictException("The appointment link cannot be changed after visit creation.");

            var doctorId = visit.DoctorId;
            if (visit.PatientId != dto.PatientId || visit.DoctorId != dto.DoctorId)
            {
                if (!_access.IsAdmin) throw new ForbiddenOperationException();
                if (visit.AppointmentId.HasValue)
                    throw new RequestConflictException("The patient and doctor of a linked visit cannot be changed.");
                if (await _uow.Documents.HasDocumentsAsync(id, ct) ||
                    await _uow.Prescriptions.HasPrescriptionForVisitAsync(id, ct))
                    throw new RequestConflictException("A visit with clinical records cannot be reassigned.");

                await _access.RequirePatientAsync(dto.PatientId, ct);
                if (visit.DoctorId != dto.DoctorId)
                    doctorId = await ResolveDoctorAsync(dto.DoctorId);
            }

            var reopening = visit.Status == VisitStatus.Completed && dto.Status == VisitStatus.Draft;
            if (reopening)
            {
                if (doctorId == visit.DoctorId)
                    await ResolveDoctorAsync(doctorId);
                await _uow.Prescriptions.RevokeReleasesForVisitAsync(id, ct);
            }

            if (visit.Status != dto.Status && visit.AppointmentId is int appointmentId)
            {
                var appointment = await GetAppointmentAsync(appointmentId, ct);
                if (appointment.PatientId != visit.PatientId || appointment.DoctorId != visit.DoctorId)
                    throw new RequestConflictException("The patient and doctor must match the appointment.");
                if (reopening && appointment.Status is (AppointmentStatus.Completed or AppointmentStatus.CheckedIn))
                    appointment.Status = AppointmentStatus.CheckedIn;
                else if (!reopening && appointment.Status == AppointmentStatus.CheckedIn)
                    appointment.Status = AppointmentStatus.Completed;
                else
                    throw new RequestConflictException("The appointment status is incompatible with this visit transition.");
            }

            _mapper.Map(dto, visit);
            visit.DoctorId = doctorId;
            _uow.Visits.Update(visit);

            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return _mapper.Map<ReadVisitDto>(visit);

        }

        private async Task<Appointment> GetAppointmentAsync(int appointmentId, CancellationToken ct)
        {
            return await _uow.Appointments.GetByIdAsync(appointmentId, ct)
                ?? throw new KeyNotFoundException($"Appointment with id {appointmentId} not found.");
        }

        private async Task<string> ResolveDoctorAsync(string? requestedDoctorId)
        {
            if (_access.IsDoctor)
            {
                if (requestedDoctorId != null && !string.Equals(requestedDoctorId, _access.UserId, StringComparison.Ordinal))
                    throw new ForbiddenOperationException();
                requestedDoctorId = _access.UserId;
            }
            else if (!_access.IsAdmin)
            {
                throw new ForbiddenOperationException();
            }

            if (string.IsNullOrWhiteSpace(requestedDoctorId))
                throw new RequestValidationException("DoctorId is required when selecting a doctor.");

            var doctor = await _users.FindByIdAsync(requestedDoctorId);
            if (doctor == null || !CurrentAccount.HasValidRole(doctor, await _users.GetRolesAsync(doctor), nameof(UserRole.Doctor)))
                throw new RequestValidationException("The selected user is not an active doctor account.");
            return doctor.Id;
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var visit = await _uow.Visits.GetByIdAsync(id, ct);
            
            if(visit == null)
            {
                throw new KeyNotFoundException($"Visit with id {id} not found");
            }

            _access.RequireVisitOwner(visit);
            if (visit.AppointmentId.HasValue && visit.Status == VisitStatus.Completed)
                throw new RequestConflictException("Reopen the linked visit before deleting it.");

            var hasDocument = await _uow.Documents.HasDocumentsAsync(id, ct);

            if (hasDocument)
            {
                throw new RequestConflictException("You cannot delete this visit, because it has documents");
            }

            var hasPrescription = await _uow.Prescriptions.HasPrescriptionForVisitAsync(id, ct);

            if (hasPrescription)
            {
                throw new RequestConflictException("You cannot delete this visit, because it has prescriptions");
            }

            _uow.Visits.Delete(visit);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
    }
}
