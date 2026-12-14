using AutoMapper;
using Clinic_Management.Auth;
using Clinic_Management.Configurations;
using Clinic_Management.DTOs.Appointment;
using Clinic_Management.DTOs.AppointmentRequests;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;
using Microsoft.Extensions.Options;

namespace Clinic_Management.Services.Implementations;

public class AppointmentRequestService(
    IUnitOfWork unitOfWork, IMapper mapper, ClinicalAccess access,
    IOptions<AppointmentAvailabilitySettings> availability, TimeProvider clock,
    AppointmentService appointments) : IAppointmentRequestService
{
    public async Task<AppointmentRequestReceiptDto> CreateAsync(CreateAppointmentRequestDto dto, CancellationToken ct = default)
    {
        var now = clock.GetUtcNow();
        var slot = ValidateRequestedTime(dto.RequestedDateTime, now);
        var request = new AppointmentRequest
        {
            FirstName = dto.FirstName.Trim(),
            LastName = dto.LastName.Trim(),
            PhoneNumber = dto.PhoneNumber.Trim(),
            RequestedDateTime = slot.StartTime.UtcDateTime,
            Status = AppointmentRequestStatus.Pending,
            CreatedAt = now.UtcDateTime
        };
        await unitOfWork.AppointmentRequests.CreateAsync(request, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return new AppointmentRequestReceiptDto(request.Id, request.Status, request.CreatedAt);
    }

    public async Task<AppointmentRequestPageDto> GetPageAsync(AppointmentRequestQueryDto query, CancellationToken ct = default)
    {
        var (items, total) = await unitOfWork.AppointmentRequests.GetPageAsync(query.Page, query.PageSize, query.Status, ct);
        return new AppointmentRequestPageDto(mapper.Map<List<ReadAppointmentRequestDto>>(items), query.Page, query.PageSize, total);
    }

    public async Task<ReadAppointmentRequestDto> GetByIdAsync(int id, CancellationToken ct = default) =>
        mapper.Map<ReadAppointmentRequestDto>(await FindAsync(id, ct));

    public async Task<AppointmentRequestAvailabilityDto> GetAvailabilityAsync(
        int id, DateTime? requestedDateTime, CancellationToken ct = default)
    {
        var request = await FindPendingAsync(id, ct);
        var time = requestedDateTime ?? DateTime.SpecifyKind(request.RequestedDateTime, DateTimeKind.Utc);
        var slot = ValidateRequestedTime(time, clock.GetUtcNow());
        var doctors = await appointments.GetAvailableDoctorsAsync(slot.StartTime, slot.EndTime, ct);
        var available = doctors
            .Select(doctor => new AvailableAppointmentDoctorDto(
                doctor.Id, string.IsNullOrWhiteSpace(doctor.FullName) ? doctor.Id : doctor.FullName.Trim()))
            .OrderBy(doctor => doctor.DisplayName, StringComparer.OrdinalIgnoreCase)
            .ThenBy(doctor => doctor.DoctorId, StringComparer.Ordinal)
            .ToArray();
        return new AppointmentRequestAvailabilityDto(slot.StartTime, slot.EndTime, available);
    }

    public async Task<ConfirmedAppointmentRequestDto> ConfirmAsync(
        int id, ConfirmAppointmentRequestDto dto, CancellationToken ct = default)
    {
        await using var transaction = await unitOfWork.BeginSerializableAsync(ct);
        var request = await FindPendingAsync(id, ct);
        var slot = ValidateRequestedTime(dto.AppointmentDateTime, clock.GetUtcNow());
        var appointment = await appointments.StageAppointmentAsync(new CreateAppointmentDto
        {
            PatientId = dto.PatientId,
            DoctorId = dto.DoctorId,
            StartTime = slot.StartTime.UtcDateTime,
            EndTime = slot.EndTime.UtcDateTime,
            Notes = string.Empty,
            Reason = string.Empty
        }, ct, isRequestConfirmation: true);

        request.Appointment = appointment;
        request.Status = AppointmentRequestStatus.Confirmed;
        request.ProcessedAt = clock.GetUtcNow().UtcDateTime;
        request.ProcessedByUserId = access.UserId;
        await unitOfWork.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);

        return new ConfirmedAppointmentRequestDto(
            mapper.Map<ReadAppointmentRequestDto>(request), appointments.ReadAppointment(appointment));
    }

    public async Task<ReadAppointmentRequestDto> RejectAsync(int id, CancellationToken ct = default)
    {
        var request = await FindAsync(id, ct);
        if (request.Status != AppointmentRequestStatus.Pending)
            throw new RequestConflictException("Only pending appointment requests can be rejected.");

        request.Status = AppointmentRequestStatus.Rejected;
        request.ProcessedAt = clock.GetUtcNow().UtcDateTime;
        request.ProcessedByUserId = access.UserId;
        await unitOfWork.SaveChangesAsync(ct);
        return mapper.Map<ReadAppointmentRequestDto>(request);
    }

    private async Task<AppointmentRequest> FindAsync(int id, CancellationToken ct) =>
        await unitOfWork.AppointmentRequests.GetByIdAsync(id, ct)
        ?? throw new KeyNotFoundException($"Appointment request with id {id} was not found.");

    private async Task<AppointmentRequest> FindPendingAsync(int id, CancellationToken ct)
    {
        var request = await FindAsync(id, ct);
        if (request.Status != AppointmentRequestStatus.Pending)
            throw new RequestConflictException("Only pending appointment requests can be scheduled.");
        return request;
    }

    private AppointmentAvailabilitySlotDto ValidateRequestedTime(DateTime requestedTime, DateTimeOffset now)
    {
        var settings = availability.Value;
        var zone = settings.ResolveTimeZone()!;
        var localStart = requestedTime.Kind == DateTimeKind.Utc
            ? DateTime.SpecifyKind(TimeZoneInfo.ConvertTimeFromUtc(requestedTime, zone), DateTimeKind.Unspecified)
            : requestedTime;
        if (AppointmentAvailabilitySettings.ToClinicTimestamp(localStart, zone) is not { } start)
            throw new RequestValidationException("The requested local time is ambiguous or invalid.");
        if (start < now)
            throw new RequestValidationException("The requested appointment time is in the past.");

        var clinicDate = TimeZoneInfo.ConvertTime(now, zone).Date;
        if ((localStart.Date - clinicDate).TotalDays >= settings.MaxSearchDays)
            throw new RequestValidationException($"Choose a time within {settings.MaxSearchDays} clinic calendar days, including today.");

        var duration = TimeSpan.FromMinutes(settings.DefaultDurationMinutes);
        var opening = settings.StartTime!.Value.ToTimeSpan();
        var closing = settings.EndTime!.Value.ToTimeSpan();
        var time = localStart.TimeOfDay;
        if (!settings.WorkingDays.Contains(localStart.DayOfWeek) || time < opening || time + duration > closing)
            throw new RequestValidationException("The requested appointment time is outside clinic working hours.");
        if ((time - opening).Ticks % TimeSpan.FromMinutes(settings.SlotCadenceMinutes).Ticks != 0)
            throw new RequestValidationException("Choose a time that matches the clinic's appointment slot interval.");

        if (AppointmentAvailabilitySettings.ToClinicTimestamp(localStart + duration, zone) is not { } end || end - start != duration)
            throw new RequestValidationException("The requested appointment interval crosses an invalid local time.");
        return new AppointmentAvailabilitySlotDto(start, end);
    }
}
