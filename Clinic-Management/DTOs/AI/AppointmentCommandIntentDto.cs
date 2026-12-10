using System.Text.Json.Serialization;

namespace Clinic_Management.DTOs.AI;

public enum AppointmentCommandAction { Unknown, SearchAvailability, CreateAppointment }
public enum AppointmentDateReference { Today, Tomorrow, NextWeek, UpcomingWeekday, NextWeekday, DayAfterTomorrow }
public enum AppointmentDayPeriod { Morning, Afternoon }

public sealed class AppointmentCommandIntentDto
{
    [JsonRequired] public AppointmentCommandAction Action { get; init; }
    [JsonRequired] public string? DoctorName { get; init; }
    [JsonRequired] public string? PatientName { get; init; }
    [JsonRequired] public DateOnly? FromDate { get; init; }
    [JsonRequired] public DateOnly? ToDate { get; init; }
    [JsonRequired] public string? FromMonthDay { get; init; }
    [JsonRequired] public string? ToMonthDay { get; init; }
    [JsonRequired] public AppointmentDateReference? RelativeDate { get; init; }
    [JsonRequired] public DayOfWeek? Weekday { get; init; }
    [JsonRequired] public TimeOnly? StartTime { get; init; }
    [JsonRequired] public TimeOnly? EndTime { get; init; }
    [JsonRequired] public AppointmentDayPeriod? DayPeriod { get; init; }
    [JsonRequired] public int? DurationMinutes { get; init; }
}
