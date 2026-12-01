using AutoMapper;
using Clinic_Management.DTOs.Appointment;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Identity;

using Clinic_Management.Auth;

namespace Clinic_Management.Services.Implementations
{
    public class AppointmentService : IAppointmentService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;
        private readonly ClinicalAccess _access;
        private readonly UserManager<AppUser> _userManager;

        public AppointmentService(IUnitOfWork uow, IMapper mapper, UserManager<AppUser> userManager, ClinicalAccess access)
        {
            _uow = uow;
            _mapper = mapper;
            _access = access;
            _userManager = userManager;
        }

        public async Task<IEnumerable<  ReadAppointmentDto>> GetAllAsync(CancellationToken ct = default)
        {
            var appointments = await _uow.Appointments.GetAllAsync(ct);
            return appointments.Select(ReadAppointment).ToList();
        }

        public async Task<ReadAppointmentDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
           
            var appointment = await _uow.Appointments.GetByIdAsync(id, ct);

            if(appointment == null)
            {
                throw new KeyNotFoundException($"Appointment with id {id} not found");
            }

            return ReadAppointment(appointment);
        }

        public async Task<ReadAppointmentDto> CreateAsync(CreateAppointmentDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);

            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);
            if(patient == null )
            {
                throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");
            }

            await ValidateDoctorAsync(dto.DoctorId);


            if (dto.StartTime >= dto.EndTime)
            {
                throw new RequestValidationException("Start time must be before end time");
            }

            if(dto.StartTime < DateTime.UtcNow)
            {
                throw new RequestValidationException("Appointment cannot be in the past ");
            }

            var hasOverlap = await _uow.Appointments.HasDoctorOverlapAsync(
                dto.DoctorId,
                dto.StartTime,
                dto.EndTime,
                ct
                );

            if(hasOverlap)
            {
                throw new RequestConflictException("Doctor already has an appointment in this range");
            }

            var hasOverlapPatient = await _uow.Appointments.HasPatientOverlapAsync(
                dto.PatientId,
                dto.StartTime,
                dto.EndTime,
                ct
                );
            
            if(hasOverlapPatient)
            {
                throw new RequestConflictException("Patient already has an appointent in this range");
            }
            
            var appointment = _mapper.Map<Appointment>(dto);
            appointment.Status = AppointmentStatus.Scheduled;
            if (_access.IsReceptionist)
            {
                appointment.Notes = string.Empty;
                appointment.Reason = string.Empty;
            }

            await _uow.Appointments.CreateAsync(appointment, ct);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return ReadAppointment(appointment);
        }

        public async Task<ReadAppointmentDto> UpdateAsync(int id, UpdateAppointmentDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var appointment = await _uow.Appointments.GetByIdAsync(id, ct);

            if (appointment == null)
            {
                throw new KeyNotFoundException($"Appointment with id {id} not found");
            }

            var scheduleChanged = appointment.PatientId != dto.PatientId || appointment.DoctorId != dto.DoctorId ||
                appointment.StartTime != dto.StartTime || appointment.EndTime != dto.EndTime;
            if (scheduleChanged)
            {
                if (appointment.Visit != null ||
                    appointment.Status is not (AppointmentStatus.Scheduled or AppointmentStatus.CheckedIn))
                    throw new RequestConflictException("A terminal appointment or an appointment linked to a visit cannot be rescheduled.");

                if (await _uow.Patients.GetByIdAsync(dto.PatientId, ct) == null)
                    throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");

                await ValidateDoctorAsync(dto.DoctorId);
                if (dto.StartTime >= dto.EndTime)
                    throw new RequestValidationException("Start time must be before end time.");
                if (dto.StartTime < DateTime.UtcNow)
                    throw new RequestValidationException("Appointment cannot be in the past.");

                if (await _uow.Appointments.HasDoctorOverlapForUpdateAsync(dto.DoctorId, dto.StartTime, dto.EndTime, id, ct))
                    throw new RequestConflictException("Doctor already has an appointment in this time range.");
                if (await _uow.Appointments.HasPatientOverlapForUpdateAsync(dto.PatientId, dto.StartTime, dto.EndTime, id, ct))
                    throw new RequestConflictException("Patient already has an appointment in this time range.");
            }

            var (originalReason, originalNotes) = (appointment.Reason, appointment.Notes);
            _mapper.Map(dto, appointment);
            if (_access.IsReceptionist)
            {
                appointment.Reason = originalReason;
                appointment.Notes = originalNotes;
            }
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return ReadAppointment(appointment);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var appointment = await _uow.Appointments.GetByIdAsync(id, ct);

            if(appointment is null)
            {
                throw new KeyNotFoundException($"Appointment with id {id} not found");
            }

            if (appointment.Visit != null)
                throw new RequestConflictException("An appointment linked to a visit cannot be deleted.");

            _uow.Appointments.Delete(appointment);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }

        public Task<ReadAppointmentDto> CancelAsync(int id, CancellationToken ct) =>
            ChangeStatusAsync(id, AppointmentStatus.Cancelled, ct);

        public Task<ReadAppointmentDto> CheckInAsync(int id, CancellationToken ct) =>
            ChangeStatusAsync(id, AppointmentStatus.CheckedIn, ct);

        public Task<ReadAppointmentDto> MarkNoShowAsync(int id, CancellationToken ct) =>
            ChangeStatusAsync(id, AppointmentStatus.NoShow, ct);

        private async Task<ReadAppointmentDto> ChangeStatusAsync(int id, AppointmentStatus status, CancellationToken ct)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var appointment = await _uow.Appointments.GetByIdAsync(id, ct)
                ?? throw new KeyNotFoundException("Appointment not found.");
            if (appointment.Visit != null && status is (AppointmentStatus.Cancelled or AppointmentStatus.NoShow))
                throw new RequestConflictException("An appointment linked to a visit cannot be cancelled or marked as no-show.");

            if (appointment.Status == status)
                return ReadAppointment(appointment);

            var validTransition = status switch
            {
                AppointmentStatus.CheckedIn or AppointmentStatus.NoShow => appointment.Status == AppointmentStatus.Scheduled,
                AppointmentStatus.Cancelled => appointment.Status is AppointmentStatus.Scheduled or AppointmentStatus.CheckedIn,
                _ => false
            };
            if (!validTransition)
                throw new RequestConflictException($"An appointment cannot change from {appointment.Status} to {status}.");

            if (status == AppointmentStatus.CheckedIn)
                await ValidateDoctorAsync(appointment.DoctorId);

            appointment.Status = status;
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return ReadAppointment(appointment);
        }

        private ReadAppointmentDto ReadAppointment(Appointment appointment)
        {
            var result = _mapper.Map<ReadAppointmentDto>(appointment);
            if (_access.IsReceptionist)
            {
                result.Reason = string.Empty;
                result.Notes = string.Empty;
            }
            return result;
        }

        private async Task ValidateDoctorAsync(string doctorId)
        {
            if (string.IsNullOrWhiteSpace(doctorId))
            {
                throw new RequestValidationException("Doctor id is required");
            }

            var doctor = await _userManager.FindByIdAsync(doctorId);

            if (doctor == null)
            {
                throw new KeyNotFoundException("Doctor not found");
            }

            if (!CurrentAccount.HasValidRole(doctor, await _userManager.GetRolesAsync(doctor), nameof(UserRole.Doctor)))
            {
                throw new RequestValidationException(
                    "The selected user is not a doctor");
            }
        }
    }
}
