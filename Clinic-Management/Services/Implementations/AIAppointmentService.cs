using System.Buffers.Binary;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using Clinic_Management.AI;
using Clinic_Management.AI.Interfaces;
using Clinic_Management.Auth;
using Clinic_Management.Configurations;
using Clinic_Management.DTOs.AI;
using Clinic_Management.DTOs.Appointment;
using Clinic_Management.DTOs.Patients;
using Clinic_Management.DTOs.User;
using Clinic_Management.Services.Interfaces;
using FluentValidation;
using Microsoft.Extensions.Options;

namespace Clinic_Management.Services.Implementations;

public class AIAppointmentService(
    IAIService aiService,
    IAppointmentService appointmentService,
    IUserService userService,
    IPatientService patientService,
    IValidator<AppointmentAvailabilityRequestDto> availabilityValidator,
    IValidator<CreateAppointmentDto> bookingValidator,
    IOptions<AppointmentAvailabilitySettings> availabilityOptions,
    IOptions<AISettings> aiOptions,
    TimeProvider timeProvider) : IAIAppointmentService
{
    public async Task<AppointmentTranscriptionResponseDto> TranscribeAsync(
        AppointmentTranscriptionRequestDto request, CancellationToken ct = default)
    {
        ct.ThrowIfCancellationRequested();
        if (request.Audio is not { Length: > 0 } audio)
            throw new RequestValidationException("A non-empty audio file is required.");
        if (audio.Length > aiOptions.Value.MaxTranscriptionUploadBytes)
            throw new BadHttpRequestException("The audio upload exceeds the allowed size.", StatusCodes.Status413PayloadTooLarge);

        var language = string.IsNullOrWhiteSpace(request.Language) ? null : request.Language.Trim().ToLowerInvariant();
        if (language is not (null or "sq" or "en"))
            throw new RequestValidationException("The language hint must be sq or en.");

        await using var stream = audio.OpenReadStream();
        var header = new byte[Math.Min(audio.Length, 512)];
        await stream.ReadExactlyAsync(header, ct);
        var fileName = DetectAudioFileName(header, audio.Length);
        if (fileName == null)
            throw new RequestValidationException("Unsupported audio format. Use WebM, WAV, MP4, M4A, or Ogg.");

        stream.Position = 0;
        var text = await aiService.TranscribeAudioAsync(stream, fileName, language, ct);
        if (string.IsNullOrWhiteSpace(text))
            throw new AudioTranscriptionEmptyException();

        return new(text);
    }

    private static string? DetectAudioFileName(ReadOnlySpan<byte> header, long fileLength)
    {
        if (header.Length >= 44 && header.StartsWith("RIFF"u8) && header[8..12].SequenceEqual("WAVE"u8))
            return "recording.wav";
        if (header.Length > 28 && header.StartsWith("OggS"u8) && header[4] == 0 &&
            header[26] > 0 && header.Length > 27 + header[26])
            return "recording.ogg";

        ReadOnlySpan<byte> ebml = [0x1A, 0x45, 0xDF, 0xA3];
        ReadOnlySpan<byte> webmDocType = [0x42, 0x82, 0x84, (byte)'w', (byte)'e', (byte)'b', (byte)'m'];
        if (header.StartsWith(ebml) && header[ebml.Length..].IndexOf(webmDocType) >= 0)
            return "recording.webm";

        if (header.Length < 16 || !header[4..8].SequenceEqual("ftyp"u8))
            return null;
        var boxSize = BinaryPrimitives.ReadUInt32BigEndian(header);
        if (boxSize < 16 || boxSize > fileLength || boxSize % 4 != 0)
            return null;

        var majorBrand = header[8..12];
        if (majorBrand.SequenceEqual("M4A "u8))
            return "recording.m4a";
        if (IsMp4Brand(majorBrand))
            return "recording.mp4";

        // The bytes after the minor version are compatible brands for the same container.
        var brandEnd = Math.Min((int)boxSize, header.Length);
        for (var offset = 16; offset + 4 <= brandEnd; offset += 4)
        {
            var brand = header.Slice(offset, 4);
            if (brand.SequenceEqual("M4A "u8))
                return "recording.m4a";
            if (IsMp4Brand(brand))
                return "recording.mp4";
        }
        return null;
    }

    private static bool IsMp4Brand(ReadOnlySpan<byte> brand) =>
        brand.SequenceEqual("isom"u8) || brand.SequenceEqual("mp41"u8) || brand.SequenceEqual("mp42"u8) ||
        brand.SequenceEqual("dash"u8) || brand.SequenceEqual("cmfa"u8) ||
        (brand[..3].SequenceEqual("iso"u8) && brand[3] is >= (byte)'2' and <= (byte)'9');

    public async Task<AIAppointmentCommandResponseDto> ExecuteAsync(string message, CancellationToken ct = default)
    {
        var settings = availabilityOptions.Value;
        var timeZone = settings.ResolveTimeZone()!;
        var clinicNow = TimeZoneInfo.ConvertTime(timeProvider.GetUtcNow(), timeZone);
        var intent = await aiService.ExtractAppointmentIntentAsync(message, clinicNow, ct);
        ct.ThrowIfCancellationRequested();

        if (intent == null || intent.Action is not (AppointmentCommandAction.SearchAvailability or AppointmentCommandAction.CreateAppointment))
            return new(AIAppointmentCommandStatus.InvalidCommand, "Enter a command to search for or book an appointment.");

        var isBooking = intent.Action == AppointmentCommandAction.CreateAppointment;
        if (string.IsNullOrWhiteSpace(intent.DoctorName))
            return new(AIAppointmentCommandStatus.ClarificationRequired, "Which doctor should I use?");
        if (isBooking && string.IsNullOrWhiteSpace(intent.PatientName))
            return new(AIAppointmentCommandStatus.ClarificationRequired, "Which patient is the appointment for?");
        if (intent.RelativeDate == null && intent.Weekday == null && (intent.FromDate == null || intent.ToDate == null))
            return new(AIAppointmentCommandStatus.ClarificationRequired,
                isBooking ? "Which date should I book?" : "Which date or date range should I search?");

        var doctorName = NormalizeName(intent.DoctorName);
        var patientName = intent.PatientName == null ? null : NormalizeName(intent.PatientName);
        var normalizedMessage = FoldDiacritics(NormalizeName(message));
        if (!ContainsName(normalizedMessage, doctorName) ||
            (patientName != null && !ContainsName(normalizedMessage, patientName)) ||
            !TryResolveDates(intent, DateOnly.FromDateTime(clinicNow.DateTime), out var fromDate, out var toDate))
            return new(AIAppointmentCommandStatus.InvalidCommand, "Specify the names and date range directly in the command.");

        if (isBooking && !HaveSeparateNameMentions(normalizedMessage, doctorName, patientName!))
            return new(AIAppointmentCommandStatus.ClarificationRequired, "Specify the doctor and patient separately.");
        if (isBooking && fromDate != toDate)
            return new(AIAppointmentCommandStatus.ClarificationRequired, "Choose one date for the appointment.");
        if (isBooking && (intent.StartTime is not { } bookingStart || !ContainsClockTime(normalizedMessage, bookingStart)))
            return new(AIAppointmentCommandStatus.ClarificationRequired, "What exact time should the appointment start?");

        var doctors = MatchNames((await userService.GetDoctorsAsync()).Where(doctor => doctor.FullName != doctor.Id),
            doctor => doctor.FullName, doctorName);
        ct.ThrowIfCancellationRequested();
        if (doctors.Count == 0)
            return new(AIAppointmentCommandStatus.DoctorNotFound, "No doctor matched that name.");
        if (doctors.Count > 1)
            return new(AIAppointmentCommandStatus.MultipleDoctors, "Select the intended doctor.")
                { DoctorCandidates = doctors };

        ReadPatientDto? patient = null;
        if (patientName != null)
        {
            var patients = MatchNames(await patientService.GetAllAsync(ct),
                candidate => $"{candidate.FirstName} {candidate.LastName}", patientName);
            if (patients.Count == 0)
                return new(AIAppointmentCommandStatus.PatientNotFound, "No patient matched that name.");
            if (patients.Count > 1)
                return new(AIAppointmentCommandStatus.MultiplePatients, "Select the intended patient.")
                {
                    PatientCandidates = patients.Select(candidate =>
                        PatientCandidate(candidate, includeDateOfBirth: isBooking))
                        .OrderBy(candidate => candidate.FullName).ThenBy(candidate => candidate.PatientId).ToList()
                };
            patient = patients[0];
        }

        if (isBooking)
            return await GetBookingPreviewAsync(intent, normalizedMessage, doctors[0], patient!, fromDate, timeZone,
                settings.DefaultDurationMinutes, ct);

        var startTime = intent.StartTime;
        var endTime = intent.EndTime;
        var noon = new TimeOnly(12, 0);
        // Phase 1 intersects these bounds with clinic hours for each working day.
        switch (intent.DayPeriod)
        {
            case null:
                break;
            case AppointmentDayPeriod.Morning:
                endTime = endTime < noon ? endTime : noon;
                break;
            case AppointmentDayPeriod.Afternoon:
                startTime = startTime > noon ? startTime : noon;
                break;
            default:
                return new(AIAppointmentCommandStatus.InvalidCommand, "Specify a valid time window.");
        }

        var request = new AppointmentAvailabilityRequestDto
        {
            DoctorId = doctors[0].Id,
            PatientId = patient?.PatientId,
            FromDate = fromDate,
            ToDate = toDate,
            StartTime = startTime,
            EndTime = endTime,
            DurationMinutes = intent.DurationMinutes ?? settings.DefaultDurationMinutes
        };
        var validation = await availabilityValidator.ValidateAsync(request, ct);
        if (!validation.IsValid)
            return new(AIAppointmentCommandStatus.InvalidCommand, validation.Errors[0].ErrorMessage);

        return new(AIAppointmentCommandStatus.Availability)
        {
            Doctor = doctors[0],
            FromDate = request.FromDate,
            ToDate = request.ToDate,
            DurationMinutes = request.DurationMinutes,
            Slots = await appointmentService.GetAvailabilityAsync(request, ct)
        };
    }

    private async Task<AIAppointmentCommandResponseDto> GetBookingPreviewAsync(AppointmentCommandIntentDto intent,
        string normalizedMessage, ReadDoctorDto doctor, ReadPatientDto patient, DateOnly date, TimeZoneInfo timeZone,
        int defaultDurationMinutes, CancellationToken ct)
    {
        var start = intent.StartTime!.Value;
        if (intent.EndTime is { } statedEnd && !ContainsClockTime(normalizedMessage, statedEnd))
            return new(AIAppointmentCommandStatus.InvalidCommand, "Specify the end time directly in the command.");

        var startOfDay = start.ToTimeSpan();
        var duration = intent.EndTime is { } end
            ? end.ToTimeSpan() - startOfDay
            : TimeSpan.FromMinutes(intent.DurationMinutes ?? defaultDurationMinutes);
        var endOfDay = startOfDay + duration;
        if (duration <= TimeSpan.Zero || endOfDay >= TimeSpan.FromDays(1) || duration.Ticks % TimeSpan.TicksPerMinute != 0)
            return new(AIAppointmentCommandStatus.InvalidCommand,
                "Use a positive duration in whole minutes and an end time on the same day.");
        var durationMinutes = (int)duration.TotalMinutes;
        if (intent.DurationMinutes is int statedDuration && statedDuration != durationMinutes)
            return new(AIAppointmentCommandStatus.InvalidCommand, "The end time and appointment duration disagree.");

        var startTimestamp = AppointmentAvailabilitySettings.ToClinicTimestamp(date.ToDateTime(start), timeZone);
        var endTimestamp = AppointmentAvailabilitySettings.ToClinicTimestamp(date.ToDateTime(TimeOnly.FromTimeSpan(endOfDay)), timeZone);
        if (startTimestamp is not { } localStart || endTimestamp is not { } localEnd || localEnd - localStart != duration)
            return new(AIAppointmentCommandStatus.InvalidCommand,
                "Choose an unambiguous clinic-local interval outside a clock change.");

        var request = new CreateAppointmentDto
        {
            DoctorId = doctor.Id,
            PatientId = patient.PatientId,
            StartTime = localStart.UtcDateTime,
            EndTime = localEnd.UtcDateTime,
            Reason = string.Empty,
            Notes = string.Empty
        };
        var validation = await bookingValidator.ValidateAsync(request, ct);
        if (!validation.IsValid)
            return new(AIAppointmentCommandStatus.InvalidCommand, validation.Errors[0].ErrorMessage);

        var issue = await appointmentService.GetBookingSlotIssueAsync(request, ct);
        if (issue == null)
            return new(AIAppointmentCommandStatus.BookingPreview)
            {
                Doctor = doctor,
                BookingPreview = new(PatientCandidate(patient, includeDateOfBirth: true), date,
                    localStart, localEnd, durationMinutes, request)
            };

        var alternatives = await appointmentService.GetAvailabilityAsync(new AppointmentAvailabilityRequestDto
        {
            DoctorId = request.DoctorId,
            PatientId = request.PatientId,
            FromDate = date,
            ToDate = date,
            DurationMinutes = durationMinutes
        }, ct);
        return new(AIAppointmentCommandStatus.SlotUnavailable, issue)
        {
            Doctor = doctor,
            FromDate = date,
            ToDate = date,
            DurationMinutes = durationMinutes,
            Slots = alternatives.OrderBy(slot => (slot.StartTime - localStart).Duration())
                .ThenBy(slot => slot.StartTime).Take(3).ToList()
        };
    }

    private static AIAppointmentPatientCandidateDto PatientCandidate(ReadPatientDto patient, bool includeDateOfBirth) =>
        new(patient.PatientId, $"{patient.FirstName} {patient.LastName}")
        {
            DateOfBirth = includeDateOfBirth ? DateOnly.FromDateTime(patient.DateOfBirth) : null
        };

    private static bool ContainsClockTime(string message, TimeOnly time)
    {
        const string clockPattern = """
            (?<![\p{L}\p{N}:])
            (?:
                (?<clock>[0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?)(?:\s*(?<period>[ap]m))?
                | (?<clock>[0-9]{1,2})\s*(?<period>[ap]m)
                | (?:at|ora|oren)\s+(?<clock>[0-9]{1,2})(?!\.[0-9]|\s*[ap]m\b)
            )
            (?![\p{L}\p{N}:])
            """;
        foreach (Match match in Regex.Matches(message, clockPattern,
            RegexOptions.IgnoreCase | RegexOptions.CultureInvariant | RegexOptions.IgnorePatternWhitespace))
        {
            var clock = match.Groups["clock"].Value;
            if (!clock.Contains(':'))
                clock += ":00";
            if (match.Groups["period"].Success)
                clock += " " + match.Groups["period"].Value;
            if (TimeOnly.TryParse(clock, CultureInfo.InvariantCulture, DateTimeStyles.None, out var statedTime) && time == statedTime)
                return true;
        }

        return false;
    }

    private static bool TryResolveDates(AppointmentCommandIntentDto intent, DateOnly today,
        out DateOnly fromDate, out DateOnly toDate)
    {
        fromDate = toDate = default;
        if (intent.RelativeDate == null && intent.Weekday == null &&
            intent.FromDate is { } explicitFrom && intent.ToDate is { } explicitTo)
        {
            fromDate = explicitFrom;
            toDate = explicitTo;
            return true;
        }

        var usesWeekday = intent.RelativeDate is AppointmentDateReference.UpcomingWeekday or AppointmentDateReference.NextWeekday;
        if (intent.FromDate != null || intent.ToDate != null || usesWeekday != intent.Weekday.HasValue ||
            (intent.Weekday is { } weekday && !Enum.IsDefined(weekday)))
            return false;

        var nextMonday = today.AddDays(7 - (((int)today.DayOfWeek + 6) % 7));
        var requestedWeekday = (int)intent.Weekday.GetValueOrDefault();
        (fromDate, toDate) = intent.RelativeDate switch
        {
            AppointmentDateReference.Today => (today, today),
            AppointmentDateReference.Tomorrow => SingleDay(today.AddDays(1)),
            AppointmentDateReference.NextWeek => (nextMonday, nextMonday.AddDays(6)),
            AppointmentDateReference.UpcomingWeekday => SingleDay(today.AddDays((requestedWeekday - (int)today.DayOfWeek + 7) % 7)),
            AppointmentDateReference.NextWeekday => SingleDay(nextMonday.AddDays((requestedWeekday + 6) % 7)),
            _ => (default, default)
        };
        return fromDate != default;

        static (DateOnly, DateOnly) SingleDay(DateOnly day) => (day, day);
    }

    private static string NormalizeName(string name) =>
        string.Join(' ', name.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));

    private static string FoldDiacritics(string name) =>
        string.Concat(name.Normalize(NormalizationForm.FormD)
            .Where(character => CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark));

    private static bool ContainsName(string normalizedMessage, string name) =>
        NameMentions(normalizedMessage, name).Any();

    private static bool HaveSeparateNameMentions(string normalizedMessage, string doctorName, string patientName)
    {
        var patientMentions = NameMentions(normalizedMessage, patientName);
        return NameMentions(normalizedMessage, doctorName).Any(doctor => patientMentions.Any(patient =>
            doctor.Index + doctor.Length <= patient.Index || patient.Index + patient.Length <= doctor.Index));
    }

    private static IEnumerable<Match> NameMentions(string normalizedMessage, string name)
    {
        var foldedName = FoldDiacritics(name);
        return foldedName.Length == 0
            ? []
            : Regex.Matches(normalizedMessage, $@"(?<![\p{{L}}\p{{N}}]){Regex.Escape(foldedName)}(?![\p{{L}}\p{{N}}])",
                RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    }

    private static List<T> MatchNames<T>(IEnumerable<T> people, Func<T, string> getName, string query)
    {
        var names = people.Select(person => (Person: person, Name: NormalizeName(getName(person)))).ToList();
        var exact = names.Where(person => string.Equals(person.Name, query, StringComparison.OrdinalIgnoreCase))
            .Select(person => person.Person).ToList();
        if (exact.Count > 0)
            return exact;

        var foldedQuery = FoldDiacritics(query);
        var folded = names.Select(person => (person.Person, Name: FoldDiacritics(person.Name))).ToList();
        var full = folded.Where(person => string.Equals(person.Name, foldedQuery, StringComparison.OrdinalIgnoreCase))
            .Select(person => person.Person).ToList();
        return full.Count > 0 ? full : folded.Where(person => person.Name.Contains(foldedQuery, StringComparison.OrdinalIgnoreCase))
            .Select(person => person.Person).ToList();
    }
}
