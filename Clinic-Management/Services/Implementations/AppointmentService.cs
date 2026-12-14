using AutoMapper;
using Clinic_Management.Configurations;
using Clinic_Management.DTOs.Appointment;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

using Clinic_Management.Auth;

namespace Clinic_Management.Services.Implementations
{
    public class AppointmentService : IAppointmentService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;
        private readonly ClinicalAccess _access;
        private readonly UserManager<AppUser> _userManager;
        private readonly IOptions<AppointmentAvailabilitySettings> _availabilityOptions;
        private readonly TimeProvider _timeProvider;

        public AppointmentService(IUnitOfWork uow, IMapper mapper, UserManager<AppUser> userManager, ClinicalAccess access,
            IOptions<AppointmentAvailabilitySettings> availabilityOptions, TimeProvider timeProvider)
        {
            _uow = uow;
            _mapper = mapper;
            _access = access;
            _userManager = userManager;
            _availabilityOptions = availabilityOptions;
            _timeProvider = timeProvider;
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

        public async Task<IReadOnlyList<AppointmentAvailabilitySlotDto>> GetAvailabilityAsync(
            AppointmentAvailabilityRequestDto request, CancellationToken ct = default)
        {
            await ValidateDoctorAsync(request.DoctorId);
            if (request.PatientId is int patientId && await _uow.Patients.GetByIdAsync(patientId, ct) == null)
                throw new KeyNotFoundException($"Patient with id {patientId} not found");

            var settings = _availabilityOptions.Value;
            var timeZone = settings.ResolveTimeZone()!;
            var now = _timeProvider.GetUtcNow();
            var candidates = GetCandidateSlots(request, settings, timeZone, now, ct);
            if (candidates.Count == 0)
                return [];

            candidates.Sort((left, right) => left.StartTime.CompareTo(right.StartTime));
            // datetime2 has no offset. Compare stored values as UTC, as the appointment UI does.
            var busyIntervals = await _uow.Appointments.GetBusyIntervalsAsync(
                request.DoctorId, request.PatientId, candidates[0].StartTime.UtcDateTime,
                candidates[^1].EndTime.UtcDateTime, ct);
            var mergedIntervals = MergeBusyIntervals(busyIntervals);
            var availableSlots = new List<AppointmentAvailabilitySlotDto>();
            var busyIndex = 0;
            foreach (var slot in candidates)
            {
                var startUtc = slot.StartTime.UtcDateTime;
                var endUtc = slot.EndTime.UtcDateTime;
                while (busyIndex < mergedIntervals.Count && mergedIntervals[busyIndex].EndTime <= startUtc)
                    busyIndex++;

                if (busyIndex == mergedIntervals.Count || endUtc <= mergedIntervals[busyIndex].StartTime)
                    availableSlots.Add(slot);
            }

            return availableSlots;
        }

        private static List<AppointmentAvailabilitySlotDto> GetCandidateSlots(
            AppointmentAvailabilityRequestDto request, AppointmentAvailabilitySettings settings,
            TimeZoneInfo timeZone, DateTimeOffset now, CancellationToken ct)
        {
            var slots = new List<AppointmentAvailabilitySlotDto>();
            var duration = TimeSpan.FromMinutes(request.DurationMinutes ?? settings.DefaultDurationMinutes);
            var cadence = TimeSpan.FromMinutes(settings.SlotCadenceMinutes);
            var openingTime = settings.StartTime!.Value;
            var closingTime = settings.EndTime!.Value;
            var opening = openingTime.ToTimeSpan();
            var firstStart = request.StartTime is { } startFilter && startFilter > openingTime
                ? startFilter.ToTimeSpan() : opening;
            var windowEnd = request.EndTime is { } endFilter && endFilter < closingTime
                ? endFilter : closingTime;
            var lastStart = windowEnd.ToTimeSpan() - duration;
            var clinicDate = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(now, timeZone).DateTime);
            var firstDay = Math.Max(request.FromDate.DayNumber, clinicDate.DayNumber);

            for (var day = firstDay; day <= request.ToDate.DayNumber; day++)
            {
                ct.ThrowIfCancellationRequested();
                var date = DateOnly.FromDayNumber(day);
                if (!settings.WorkingDays.Contains(date.DayOfWeek))
                    continue;

                for (var time = opening; time <= lastStart; time += cadence)
                {
                    if (time < firstStart)
                        continue;

                    var localStart = date.ToDateTime(TimeOnly.FromTimeSpan(time));
                    var start = AppointmentAvailabilitySettings.ToClinicTimestamp(localStart, timeZone);
                    if (start is not { } startTime || startTime < now)
                        continue;

                    var end = AppointmentAvailabilitySettings.ToClinicTimestamp(localStart + duration, timeZone);
                    if (end is { } endTime && endTime - startTime == duration)
                        slots.Add(new AppointmentAvailabilitySlotDto(startTime, endTime));
                }
            }

            return slots;
        }

        private static List<AppointmentBusyInterval> MergeBusyIntervals(List<AppointmentBusyInterval> intervals)
        {
            var merged = new List<AppointmentBusyInterval>();
            foreach (var interval in intervals)
            {
                if (merged.Count == 0 || merged[^1].EndTime < interval.StartTime)
                    merged.Add(interval);
                else if (interval.EndTime > merged[^1].EndTime)
                    merged[^1] = new AppointmentBusyInterval(merged[^1].StartTime, interval.EndTime);
            }

            return merged;
        }

        public async Task<string?> GetBookingSlotIssueAsync(CreateAppointmentDto request, CancellationToken ct = default)
        {
            await ValidateDoctorAsync(request.DoctorId);
            if (await _uow.Patients.GetByIdAsync(request.PatientId, ct) == null)
                throw new KeyNotFoundException($"Patient with id {request.PatientId} not found");

            if (request.StartTime.Kind != DateTimeKind.Utc || request.EndTime.Kind != DateTimeKind.Utc ||
                request.StartTime >= request.EndTime)
                throw new RequestValidationException("The booking must have a valid UTC start and end time.");
            if (request.StartTime < _timeProvider.GetUtcNow().UtcDateTime)
                return "The requested start time is in the past.";

            var settings = _availabilityOptions.Value;
            var timeZone = settings.ResolveTimeZone()!;
            var localStart = TimeZoneInfo.ConvertTimeFromUtc(request.StartTime, timeZone);
            var localEnd = TimeZoneInfo.ConvertTimeFromUtc(request.EndTime, timeZone);
            if (localStart.Date != localEnd.Date || !settings.WorkingDays.Contains(localStart.DayOfWeek) ||
                TimeOnly.FromDateTime(localStart) < settings.StartTime || TimeOnly.FromDateTime(localEnd) > settings.EndTime)
                return "The requested interval is outside clinic working hours.";

            if (await _uow.Appointments.HasDoctorOverlapAsync(request.DoctorId, request.StartTime, request.EndTime, ct) ||
                await _uow.Appointments.HasPatientOverlapAsync(request.PatientId, request.StartTime, request.EndTime, ct))
                return "The requested interval is unavailable for the selected doctor or patient.";

            return null;
        }

        public async Task<ReadAppointmentDto> CreateAsync(CreateAppointmentDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var appointment = await StageAppointmentAsync(dto, ct);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return ReadAppointment(appointment);
        }

        // The caller owns the serializable transaction and commits the staged changes.
        internal async Task<Appointment> StageAppointmentAsync(
            CreateAppointmentDto dto, CancellationToken ct, bool isRequestConfirmation = false)
        {
            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);
            if(patient == null )
            {
                throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");
            }

            await ValidateDoctorAsync(dto.DoctorId, requireActive: isRequestConfirmation);


            if (dto.StartTime >= dto.EndTime)
            {
                throw new RequestValidationException("Start time must be before end time");
            }

            var now = isRequestConfirmation ? _timeProvider.GetUtcNow().UtcDateTime : DateTime.UtcNow;
            if(dto.StartTime < now)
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
            return appointment;
        }

        internal async Task<List<AppUser>> GetAvailableDoctorsAsync(
            DateTimeOffset start, DateTimeOffset end, CancellationToken ct)
        {
            var doctors = await _userManager.GetUsersInRoleAsync(nameof(UserRole.Doctor));
            var busyIds = (await _uow.Appointments.GetBusyDoctorIdsAsync(start.UtcDateTime, end.UtcDateTime, ct))
                .ToHashSet(StringComparer.OrdinalIgnoreCase);
            var now = _timeProvider.GetUtcNow();
            var available = new List<AppUser>();
            foreach (var doctor in doctors)
            {
                ct.ThrowIfCancellationRequested();
                if (!busyIds.Contains(doctor.Id) && IsActive(doctor, now) && await HasDoctorRoleAsync(doctor))
                    available.Add(doctor);
            }
            return available;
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

        internal ReadAppointmentDto ReadAppointment(Appointment appointment)
        {
            var result = _mapper.Map<ReadAppointmentDto>(appointment);
            if (_access.IsReceptionist)
            {
                result.Reason = string.Empty;
                result.Notes = string.Empty;
            }
            return result;
        }

        private async Task ValidateDoctorAsync(string doctorId, bool requireActive = false)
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

            if (!await HasDoctorRoleAsync(doctor))
            {
                throw new RequestValidationException(
                    "The selected user is not a doctor");
            }

            if (requireActive && !IsActive(doctor, _timeProvider.GetUtcNow()))
                throw new RequestValidationException("The selected doctor is not active.");
        }

        private async Task<bool> HasDoctorRoleAsync(AppUser doctor) =>
            CurrentAccount.HasValidRole(doctor, await _userManager.GetRolesAsync(doctor), nameof(UserRole.Doctor));

        private static bool IsActive(AppUser doctor, DateTimeOffset now) =>
            !doctor.LockoutEnabled || doctor.LockoutEnd is not { } lockoutEnd || lockoutEnd < now;
    }
}
