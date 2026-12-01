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
            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);

            if(patient == null)
            {
                throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");
            }

            var doctorId = await ResolveDoctorAsync(dto.DoctorId);
            if(dto.AppointmentId.HasValue)
            {
                var appoitment = await _uow.Appointments.GetByIdAsync(dto.AppointmentId.Value, ct);

                if(appoitment == null)
                {
                    throw new KeyNotFoundException($"Appointment with id {dto.AppointmentId} not found");
                }

                if(appoitment.PatientId != dto.PatientId)
                {
                    throw new RequestConflictException("Appointment does not belong  to the select patient");
                }

                if (appoitment.DoctorId != doctorId ||
                    (_access.IsDoctor && appoitment.Status is AppointmentStatus.Cancelled or AppointmentStatus.NoShow))
                    throw new RequestConflictException("The appointment is incompatible with this visit.");

                var hasVisit = await _uow.Visits.HasVisitForAppointmentAsync(dto.AppointmentId.Value, ct);

                if (hasVisit)
                {
                    throw new RequestConflictException("Appointment already has a visit");
                }
            }


            var visit = _mapper.Map<Visit>(dto);
            visit.DoctorId = doctorId;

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
            var reassigning = visit.PatientId != dto.PatientId || visit.DoctorId != dto.DoctorId;
            if (reassigning && !_access.IsAdmin) throw new ForbiddenOperationException();
            if (reassigning && (await _uow.Documents.HasDocumentsAsync(id, ct) ||
                await _uow.Prescriptions.HasPrescriptionForVisitAsync(id, ct)))
                throw new RequestConflictException("A visit with clinical records cannot be reassigned.");
            var doctorId = visit.DoctorId == dto.DoctorId ? visit.DoctorId : await ResolveDoctorAsync(dto.DoctorId);

            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);

            if (patient == null)
            {
                throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");
            }

            if (dto.AppointmentId.HasValue)
            {
                var appoitment = await _uow.Appointments.GetByIdAsync(dto.AppointmentId.Value, ct);

                if (appoitment == null)
                {
                    throw new KeyNotFoundException($"Appointment with id {dto.AppointmentId} not found");
                }

                if (appoitment.PatientId != dto.PatientId)
                {
                    throw new RequestConflictException("Appointment does not belong  to the select patient");
                }

                if (appoitment.DoctorId != doctorId || (_access.IsDoctor && visit.AppointmentId != dto.AppointmentId &&
                    appoitment.Status is AppointmentStatus.Cancelled or AppointmentStatus.NoShow))
                    throw new RequestConflictException("The appointment is incompatible with this visit.");

                var hasVisit = await _uow.Visits.HasVisitForAppointmentUpdateAsync(dto.AppointmentId.Value, id, ct);

                if(hasVisit)
                {
                    throw new RequestConflictException("This appointment already has another visit");
                }
            }

            if (visit.Status == VisitStatus.Completed && dto.Status != VisitStatus.Completed)
                await _uow.Prescriptions.RevokeReleasesForVisitAsync(id, ct);

            _mapper.Map(dto, visit);
            visit.DoctorId = doctorId;
            _uow.Visits.Update(visit);

            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return _mapper.Map<ReadVisitDto>(visit);

        }

        private async Task<string> ResolveDoctorAsync(string requestedDoctorId)
        {
            if (_access.IsDoctor)
            {
                if (!string.Equals(requestedDoctorId, _access.UserId, StringComparison.Ordinal))
                    throw new ForbiddenOperationException();
                return _access.UserId;
            }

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
