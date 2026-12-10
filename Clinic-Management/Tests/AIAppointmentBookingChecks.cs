using System.Text.Json;
using Clinic_Management.Data;
using Clinic_Management.DTOs.AI;
using Clinic_Management.Entities;

internal static class AIAppointmentBookingChecks
{
    private const string CommandUrl = "/api/ai/appointments/command";
    private const string CreateUrl = "/api/Appointment";
    private static readonly DateOnly FreeDay = new(2030, 1, 10);

    internal static async Task RunAsync(RecordingAi ai, ClinicDbContext db, AppUser doctor, Patient patient,
        string admin, string reception, string doctorToken, string patientToken,
        Func<string, int, string?, string, object?, Task<string>> send,
        Func<string, string?, string, object?, Task<(int Code, string Content)>> sendRequest)
    {
        var originalAppointments = await AIAppointmentChecks.AppointmentSnapshot(db);
        const string explicitTimes = "Ma rezervo nje termin per Arta Test te doktori Art Gashi me 10.01.2030 nga ora 14:07 deri ne 14:52.";
        var explicitIntent = Booking(FreeDay, new TimeOnly(14, 7), end: new TimeOnly(14, 52));
        var callCount = ai.AppointmentCommands.Count;
        ai.AppointmentIntent = () => explicitIntent;
        await send(CommandUrl, 401, null, "POST", new { message = explicitTimes });
        await send(CommandUrl, 403, doctorToken, "POST", new { message = explicitTimes });
        await send(CommandUrl, 403, patientToken, "POST", new { message = explicitTimes });
        Expect(ai.AppointmentCommands.Count == callCount, "Unauthorized booking commands must not reach the intent provider.");

        async Task<JsonElement> Command(string message, AppointmentCommandIntentDto? intent, AIAppointmentCommandStatus status)
        {
            ai.AppointmentIntent = () => intent;
            var previousCalls = ai.AppointmentCommands.Count;
            using var json = JsonDocument.Parse(await send(CommandUrl, 200, reception, "POST", new { message }));
            var actual = json.RootElement.GetProperty("status").GetString();
            Expect(actual == status.ToString(), $"Expected {status}, got {actual}, for {message}. {json.RootElement}");
            Expect(ai.AppointmentCommands.Count == previousCalls + 1, "A booking command requires one intent extraction.");
            return json.RootElement.Clone();
        }

        async Task<JsonElement> Preview(string message, AppointmentCommandIntentDto intent, DateOnly date,
            TimeOnly start, int duration, int expectedPatientId)
        {
            var response = await Command(message, intent, AIAppointmentCommandStatus.BookingPreview);
            var preview = response.GetProperty("bookingPreview");
            var create = preview.GetProperty("createRequest");
            var local = new DateTimeOffset(date.ToDateTime(start), TimeSpan.FromHours(1));
            Expect(preview.GetProperty("date").GetString() == date.ToString("yyyy-MM-dd") &&
                preview.GetProperty("startTime").GetDateTimeOffset().EqualsExact(local) &&
                preview.GetProperty("endTime").GetDateTimeOffset().EqualsExact(local.AddMinutes(duration)) &&
                preview.GetProperty("durationMinutes").GetInt32() == duration,
                "The preview must carry the interpreted date, duration and exact local interval.");
            Expect(response.GetProperty("doctor").GetProperty("id").GetString() == doctor.Id &&
                preview.GetProperty("patient").GetProperty("patientId").GetInt32() == expectedPatientId &&
                create.GetProperty("doctorId").GetString() == doctor.Id &&
                create.GetProperty("patientId").GetInt32() == expectedPatientId &&
                create.GetProperty("startTime").GetString()!.EndsWith('Z') &&
                create.GetProperty("endTime").GetString()!.EndsWith('Z') &&
                create.GetProperty("startTime").GetDateTime() == local.UtcDateTime &&
                create.GetProperty("endTime").GetDateTime() == local.AddMinutes(duration).UtcDateTime,
                "The create DTO must contain resolved IDs and matching UTC timestamps.");
            return create;
        }

        async Task<JsonElement> Unavailable(string message, AppointmentCommandIntentDto intent)
        {
            var response = await Command(message, intent, AIAppointmentCommandStatus.SlotUnavailable);
            Expect(!response.TryGetProperty("bookingPreview", out _), "Unavailable slots must not produce a create payload.");
            return response.GetProperty("slots");
        }

        await Preview(explicitTimes, explicitIntent, FreeDay, new TimeOnly(14, 7), 45, patient.PatientId);
        await Preview("Book an appointment for Arta Test with doctor Art Gashi tomorrow at 2 pm for 45 minutes.",
            Booking(null, new TimeOnly(14, 0), duration: 45, relative: AppointmentDateReference.Tomorrow),
            new DateOnly(2030, 1, 8), new TimeOnly(14, 0), 45, patient.PatientId);
        await Preview("Më bëj një termin për Arta Test te doktori Art Gashi më 10.01.2030 në orën 10:00.",
            Booking(FreeDay, new TimeOnly(10, 0)), FreeDay, new TimeOnly(10, 0), 30, patient.PatientId);

        // These adjacent nonblocking appointments occupy 11:00 and 11:30 in the Phase 1 fixtures.
        using var patientList = JsonDocument.Parse(await send("/api/Patient", 200, reception, "GET", null));
        var secondPatientId = patientList.RootElement.EnumerateArray()
            .Single(row => row.GetProperty("firstName").GetString() == "Second").GetProperty("patientId").GetInt32();
        var busyDay = new DateOnly(2030, 1, 8);
        await Preview("Book Second Test with Art Gashi on 2030-01-08 at 11:00 for 60 minutes.",
            Booking(busyDay, new TimeOnly(11, 0), patient: "Second Test", duration: 60),
            busyDay, new TimeOnly(11, 0), 60, secondPatientId);

        await Command("Book Art Gashi on 2030-01-10 at 10:00.", Booking(FreeDay, new TimeOnly(10, 0), patient: null),
            AIAppointmentCommandStatus.ClarificationRequired);
        await Command("Book Art Gashi on 2030-01-10 at 10:00.", Booking(FreeDay, new TimeOnly(10, 0), patient: "Art Gashi"),
            AIAppointmentCommandStatus.ClarificationRequired);
        await Command("Book Arta Test on 2030-01-10 at 10:00.", Booking(FreeDay, new TimeOnly(10, 0), doctor: null),
            AIAppointmentCommandStatus.ClarificationRequired);
        await Command("Book Arta Test with Art Gashi at 10:00.", Booking(null, new TimeOnly(10, 0)),
            AIAppointmentCommandStatus.ClarificationRequired);
        await Command("Book Arta Test with Art Gashi tomorrow morning.",
            Booking(null, null, relative: AppointmentDateReference.Tomorrow), AIAppointmentCommandStatus.ClarificationRequired);
        await Command("Book Arta Test with Art Gashi tomorrow morning.",
            Booking(null, new TimeOnly(8, 0), relative: AppointmentDateReference.Tomorrow), AIAppointmentCommandStatus.ClarificationRequired);
        await Command("Book Arta Test with Art Gashi next week at 10:00.",
            Booking(null, new TimeOnly(10, 0), relative: AppointmentDateReference.NextWeek), AIAppointmentCommandStatus.ClarificationRequired);

        var doctorChoices = await Command("Book Arta Test with Art on 2030-01-10 at 10:00.",
            Booking(FreeDay, new TimeOnly(10, 0), doctor: "Art"), AIAppointmentCommandStatus.MultipleDoctors);
        Expect(doctorChoices.GetProperty("doctorCandidates").GetArrayLength() == 2, "No ambiguous doctor may be chosen automatically.");
        var patientChoices = await Command("Book Besim Test with Art Gashi on 2030-01-10 at 10:00.",
            Booking(FreeDay, new TimeOnly(10, 0), patient: "Besim Test"), AIAppointmentCommandStatus.MultiplePatients);
        var candidates = patientChoices.GetProperty("patientCandidates").EnumerateArray().ToList();
        Expect(candidates.Count == 2 && candidates.Select(row => row.GetProperty("dateOfBirth").GetString()).Distinct().Count() == 2,
            "Authorized patient identity fields must distinguish duplicate names.");
        foreach (var candidate in candidates)
            await send($"/api/Patient/{candidate.GetProperty("patientId").GetInt32()}", 200, reception, "GET", null);

        await Command("Book Arta Test with Art Gashi on 2030-01-10 from 14:00 to 14:45 for 30 minutes.",
            Booking(FreeDay, new TimeOnly(14, 0), end: new TimeOnly(14, 45), duration: 30), AIAppointmentCommandStatus.InvalidCommand);
        await Command("Book Arta Test with Art Gashi on 2030-01-10 from 14:00 to 13:00.",
            Booking(FreeDay, new TimeOnly(14, 0), end: new TimeOnly(13, 0)), AIAppointmentCommandStatus.InvalidCommand);
        await Command(explicitTimes, null, AIAppointmentCommandStatus.InvalidCommand);
        await Command("Book Arta Test with Art Gashi on 2030-03-31 at 02:30.",
            Booking(new DateOnly(2030, 3, 31), new TimeOnly(2, 30)), AIAppointmentCommandStatus.InvalidCommand);
        await Command("Book Arta Test with Art Gashi on 2030-10-27 at 02:30.",
            Booking(new DateOnly(2030, 10, 27), new TimeOnly(2, 30)), AIAppointmentCommandStatus.InvalidCommand);

        await Unavailable("Book Arta Test with Art Gashi on 2030-01-08 at 09:00.", Booking(busyDay, new TimeOnly(9, 0)));
        var alternatives = await Unavailable("Book Arta Test with Art Gashi on 2030-01-08 at 10:45.", Booking(busyDay, new TimeOnly(10, 45)));
        using var eligible = JsonDocument.Parse(await send(
            $"{CreateUrl}/availability?doctorId={doctor.Id}&patientId={patient.PatientId}&fromDate=2030-01-08&toDate=2030-01-08",
            200, reception, "GET", null));
        Expect(alternatives.GetArrayLength() == 3 && alternatives.EnumerateArray().All(slot =>
            eligible.RootElement.EnumerateArray().Any(eligibleSlot => eligibleSlot.GetRawText() == slot.GetRawText())),
            "Patient conflicts must suggest at most three real alternatives for the same doctor, patient, date and duration.");

        var pastDay = await Unavailable("Book Arta Test with Art Gashi on 2030-01-04 at 10:00.",
            Booking(new DateOnly(2030, 1, 4), new TimeOnly(10, 0)));
        var pastTime = await Unavailable("Book Arta Test with Art Gashi today at 09:00.",
            Booking(null, new TimeOnly(9, 0), relative: AppointmentDateReference.Today));
        var weekend = await Unavailable("Book Arta Test with Art Gashi on 2030-01-12 at 10:00.",
            Booking(new DateOnly(2030, 1, 12), new TimeOnly(10, 0)));
        var outsideHours = await Unavailable("Book Arta Test with Art Gashi on 2030-01-10 at 16:45.",
            Booking(FreeDay, new TimeOnly(16, 45)));
        Expect(pastDay.GetArrayLength() == 0 && weekend.GetArrayLength() == 0 &&
            pastTime.GetArrayLength() > 0 && outsideHours.GetArrayLength() > 0 &&
            outsideHours.EnumerateArray().All(slot => slot.GetProperty("endTime").GetDateTimeOffset().TimeOfDay <= TimeSpan.FromHours(17)),
            "Alternatives must respect the search day, past time and working hours.");

        var raceDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(45));
        if (raceDate < new DateOnly(2030, 1, 21))
            raceDate = new DateOnly(2030, 1, 21);
        while (raceDate.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
            raceDate = raceDate.AddDays(1);
        var raceMessage = $"Book Arta Test with Art Gashi on {raceDate:yyyy-MM-dd} at 10:00.";
        var raceIntent = Booking(raceDate, new TimeOnly(10, 0));
        var firstPreview = await Command(raceMessage, raceIntent, AIAppointmentCommandStatus.BookingPreview);
        var createPayload = firstPreview.GetProperty("bookingPreview").GetProperty("createRequest");
        Expect(originalAppointments == await AIAppointmentChecks.AppointmentSnapshot(db),
            "All AI command requests, including successful previews, must leave appointment records unchanged.");

        await send(CreateUrl, 201, admin, "POST", createPayload);
        await send(CreateUrl, 409, reception, "POST", createPayload);
        var afterCreate = await AIAppointmentChecks.AppointmentSnapshot(db);
        await Unavailable(raceMessage, raceIntent);
        Expect(afterCreate == await AIAppointmentChecks.AppointmentSnapshot(db), "A stale preview must never modify bookings.");

        var parallelPreview = await Command($"Book Arta Test with Art Gashi on {raceDate:yyyy-MM-dd} at 15:00.",
            Booking(raceDate, new TimeOnly(15, 0)), AIAppointmentCommandStatus.BookingPreview);
        var parallelPayload = parallelPreview.GetProperty("bookingPreview").GetProperty("createRequest");
        Expect(afterCreate == await AIAppointmentChecks.AppointmentSnapshot(db), "A second successful preview remains read-only.");
        var concurrent = await Task.WhenAll(
            sendRequest(CreateUrl, admin, "POST", parallelPayload),
            sendRequest(CreateUrl, reception, "POST", parallelPayload));
        Expect(concurrent.Select(result => result.Code).Order().SequenceEqual([201, 409]),
            "The existing booking transaction must reject one of two concurrent attempts. " +
            string.Join(" | ", concurrent.Select(result => $"{result.Code}: {result.Content}")));
    }

    private static AppointmentCommandIntentDto Booking(DateOnly? date, TimeOnly? start, string? patient = "Arta Test",
        string? doctor = "Art Gashi", TimeOnly? end = null, int? duration = null, AppointmentDateReference? relative = null) =>
        new()
        {
            Action = AppointmentCommandAction.CreateAppointment, DoctorName = doctor, PatientName = patient,
            FromDate = date, ToDate = date, RelativeDate = relative, StartTime = start, EndTime = end, DurationMinutes = duration
        };

    private static void Expect(bool condition, string message)
    {
        if (!condition) throw new InvalidOperationException(message);
    }
}
