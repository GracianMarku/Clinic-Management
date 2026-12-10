namespace Clinic_Management.Configurations
{
    public class AppointmentAvailabilitySettings
    {
        public const string SectionName = "AppointmentAvailability";

        public DayOfWeek[] WorkingDays { get; set; } = [];
        public TimeOnly? StartTime { get; set; }
        public TimeOnly? EndTime { get; set; }
        public string TimeZoneId { get; set; } = string.Empty;
        public int DefaultDurationMinutes { get; set; }
        public int SlotCadenceMinutes { get; set; }
        public int MaxSearchDays { get; set; }

        internal TimeSpan WorkingDuration => EndTime.GetValueOrDefault().ToTimeSpan() - StartTime.GetValueOrDefault().ToTimeSpan();

        internal TimeZoneInfo? ResolveTimeZone()
        {
            if (TimeZoneInfo.TryFindSystemTimeZoneById(TimeZoneId, out var timeZone))
                return timeZone;

            // Windows with NLS or invariant globalization cannot resolve IANA IDs.
            if (OperatingSystem.IsWindows() &&
                string.Equals(TimeZoneId, "Europe/Belgrade", StringComparison.OrdinalIgnoreCase) &&
                TimeZoneInfo.TryFindSystemTimeZoneById("Central Europe Standard Time", out timeZone))
                return timeZone;

            return null;
        }

        internal static DateTimeOffset? ToClinicTimestamp(DateTime localTime, TimeZoneInfo timeZone)
        {
            // An ambiguous or nonexistent wall time has no single safe booking instant.
            if (timeZone.IsInvalidTime(localTime) || timeZone.IsAmbiguousTime(localTime))
                return null;

            var offset = timeZone.GetUtcOffset(localTime);
            var utcTicks = localTime.Ticks - offset.Ticks;
            return utcTicks >= DateTime.MinValue.Ticks && utcTicks <= DateTime.MaxValue.Ticks
                ? new DateTimeOffset(localTime, offset)
                : null;
        }
    }
}
