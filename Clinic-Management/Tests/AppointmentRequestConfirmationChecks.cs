using System.Text.Json;
using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Microsoft.EntityFrameworkCore;

internal static class AppointmentRequestConfirmationChecks
{
    private const string Path = "/api/appointment-requests";
    private const string Alternative = "2030-01-14T11:00:00";
    private static readonly DateTime OriginalUtc = new(2030, 1, 14, 9, 15, 0, DateTimeKind.Utc);

    internal static async Task RunAsync(
        ClinicDbContext db, DateTimeOffset now, AppUser firstDoctor, AppUser secondDoctor, IList<AppUser> doctors,
        AppUser receptionist, Patient firstPatient, Patient secondPatient, string admin, string reception,
        string doctor, string patient, Func<string, int, string?, string, object?, Task<string>> send,
        Func<string, string?, string, object?, Task<(int Code, string Content)>> sendRequest)
    {
        var request = Pending(now);
        var conflicts = Pending(now);
        var rejected = Pending(now);
        var sameRequestRace = Pending(now);
        var rejectionRace = Pending(now);
        var firstDoctorRace = Pending(now);
        var secondDoctorRace = Pending(now);
        var firstPatientRace = Pending(now);
        var secondPatientRace = Pending(now);
        db.AppointmentRequests.AddRange(
            request, conflicts, rejected, sameRequestRace, rejectionRace, firstDoctorRace, secondDoctorRace,
            firstPatientRace, secondPatientRace);

        db.Appointments.Add(Busy(firstDoctor, secondPatient, OriginalUtc.AddMinutes(15)));
        var emptyTime = OriginalUtc.Date.AddHours(12);
        db.Appointments.AddRange(doctors.Select(user => Busy(user, secondPatient, emptyTime)));
        await db.SaveChangesAsync();
        var countBefore = await db.Appointments.CountAsync();

        var availabilityPath = Route(request, "availability");
        var confirmationPath = Route(request, "confirm");
        var choice = Choice(firstPatient.PatientId, firstDoctor.Id, Alternative);
        foreach (var (token, status) in new[] { ((string?)null, 401), (doctor, 403), (patient, 403) })
        {
            await send(availabilityPath, status, token, "GET", null);
            await send(confirmationPath, status, token, "POST", choice);
        }
        await send($"{Path}/{int.MaxValue}/availability", 404, reception, "GET", null);
        await send($"{Path}/{int.MaxValue}/confirm", 404, reception, "POST", choice);
        await send(availabilityPath + "?requestedDateTime=invalid", 400, reception, "GET", null);

        using (var requested = await AvailabilityAsync(request, reception, send))
        {
            var data = requested.RootElement;
            var start = data.GetProperty("startTime").GetDateTimeOffset();
            var end = data.GetProperty("endTime").GetDateTimeOffset();
            var available = data.GetProperty("availableDoctors").EnumerateArray().ToArray();
            Expect(start.UtcDateTime == OriginalUtc && start.Offset == TimeSpan.FromHours(1) &&
                end - start == TimeSpan.FromMinutes(30), "Availability should use the original UTC instant and default clinic interval.");
            Expect(available.All(item => item.EnumerateObject().Count() == 2) &&
                available.All(item => item.GetProperty("doctorId").GetString() != firstDoctor.Id) &&
                available.Any(item => item.GetProperty("doctorId").GetString() == secondDoctor.Id &&
                    item.GetProperty("displayName").GetString() == secondDoctor.FullName),
                "An overlap late in the interval must exclude that doctor and expose only doctor IDs and names.");
        }
        using (var alternative = await AvailabilityAsync(request, admin, send, Alternative))
        {
            var data = alternative.RootElement;
            Expect(data.GetProperty("startTime").GetDateTimeOffset().UtcDateTime == OriginalUtc.Date.AddHours(10) &&
                data.GetProperty("availableDoctors").EnumerateArray().Any(item => item.GetProperty("doctorId").GetString() == firstDoctor.Id),
                "An alternative clinic-local time should show the previously busy doctor when free.");
        }
        using (var empty = await AvailabilityAsync(request, reception, send, "2030-01-14T12:00:00Z"))
            Expect(empty.RootElement.GetProperty("availableDoctors").GetArrayLength() == 0,
                "A UTC alternative when all doctors are busy must return an empty collection.");
        Expect(await db.Appointments.CountAsync() == countBefore &&
            (await FindAsync(db, request)).Status == AppointmentRequestStatus.Pending,
            "Availability must leave appointments and the request unchanged.");

        var oldLockoutEnd = firstDoctor.LockoutEnd;
        var oldLockoutEnabled = firstDoctor.LockoutEnabled;
        try
        {
            firstDoctor.LockoutEnabled = true;
            firstDoctor.LockoutEnd = now.AddDays(30);
            await db.SaveChangesAsync();
            using var locked = await AvailabilityAsync(request, reception, send, Alternative);
            Expect(locked.RootElement.GetProperty("availableDoctors").EnumerateArray()
                .All(item => item.GetProperty("doctorId").GetString() != firstDoctor.Id),
                "A locked-out doctor must be excluded from request availability.");
            await send(confirmationPath, 400, reception, "POST", choice);
            Expect(await db.Appointments.CountAsync() == countBefore, "An ineligible doctor must not leave an appointment.");
        }
        finally
        {
            firstDoctor.LockoutEnd = oldLockoutEnd;
            firstDoctor.LockoutEnabled = oldLockoutEnabled;
            await db.SaveChangesAsync();
        }

        foreach (var invalidTime in new[] { "2030-01-07T09:00:00", "2030-01-14T10:10:00", "2030-01-14T16:45:00", "2030-02-06T10:00:00" })
        {
            await send(availabilityPath + "?requestedDateTime=" + Uri.EscapeDataString(invalidTime), 400, reception, "GET", null);
            await send(confirmationPath, 400, reception, "POST", Choice(firstPatient.PatientId, firstDoctor.Id, invalidTime));
        }
        await send(confirmationPath, 404, reception, "POST", Choice(int.MaxValue, firstDoctor.Id, Alternative));
        await send(confirmationPath, 404, reception, "POST", Choice(firstPatient.PatientId, "missing-doctor", Alternative));
        await send(confirmationPath, 400, reception, "POST", Choice(firstPatient.PatientId, receptionist.Id, Alternative));
        await send(confirmationPath, 400, reception, "POST", new
        {
            patientId = firstPatient.PatientId, doctorId = firstDoctor.Id, appointmentDateTime = Alternative, status = "Completed"
        });
        Expect(await db.Appointments.CountAsync() == countBefore &&
            (await FindAsync(db, request)).Status == AppointmentRequestStatus.Pending, "Validation failures must be non-mutating.");

        using var confirmed = JsonDocument.Parse(await send(confirmationPath, 200, reception, "POST", choice));
        var receipt = confirmed.RootElement.GetProperty("request");
        var appointment = confirmed.RootElement.GetProperty("appointment");
        var appointmentId = appointment.GetProperty("appointmentId").GetInt32();
        Expect(receipt.GetProperty("status").GetString() == "Confirmed" &&
            receipt.GetProperty("appointmentId").GetInt32() == appointmentId &&
            receipt.GetProperty("requestedDateTime").GetDateTime() == OriginalUtc &&
            receipt.GetProperty("processedByUserId").GetString() == receptionist.Id &&
            receipt.GetProperty("processedAt").GetDateTimeOffset() == now &&
            appointment.GetProperty("status").GetString() == "Scheduled" &&
            appointment.GetProperty("patientId").GetInt32() == firstPatient.PatientId &&
            appointment.GetProperty("doctorId").GetString() == firstDoctor.Id &&
            appointment.GetProperty("startTime").GetDateTime() == OriginalUtc.Date.AddHours(10) &&
            appointment.GetProperty("endTime").GetDateTime() == OriginalUtc.Date.AddHours(10).AddMinutes(30),
            "Confirmation must return the linked scheduled appointment and preserve the requested timestamp.");
        var persisted = await FindAsync(db, request);
        Expect(persisted.Status == AppointmentRequestStatus.Confirmed && persisted.AppointmentId == appointmentId &&
            persisted.RequestedDateTime == OriginalUtc && await db.Appointments.CountAsync() == countBefore + 1,
            "A successful confirmation must persist exactly one linked appointment.");

        await send(availabilityPath, 409, admin, "GET", null);
        await send(confirmationPath, 409, reception, "POST", choice);
        await send(Route(request, "reject"), 409, reception, "POST", null);
        await send(Route(rejected, "reject"), 200, reception, "POST", null);
        await send(Route(rejected, "confirm"), 409, reception, "POST", choice);
        await send(Route(rejected, "availability"), 409, reception, "GET", null);

        await send(Route(conflicts, "confirm"), 409, reception, "POST", Choice(secondPatient.PatientId, firstDoctor.Id, Alternative));
        await send(Route(conflicts, "confirm"), 409, reception, "POST", Choice(firstPatient.PatientId, secondDoctor.Id, Alternative));
        var stillPending = await FindAsync(db, conflicts);
        Expect(stillPending.Status == AppointmentRequestStatus.Pending && stillPending.AppointmentId is null &&
            stillPending.ProcessedAt is null && await db.Appointments.CountAsync() == countBefore + 1,
            "Doctor and patient conflicts must leave a pending request and no orphan appointment.");

        var sameRoute = Route(sameRequestRace, "confirm");
        var sameRace = await Task.WhenAll(
            sendRequest(sameRoute, admin, "POST", Choice(firstPatient.PatientId, firstDoctor.Id, "2030-01-15T10:00:00")),
            sendRequest(sameRoute, reception, "POST", Choice(secondPatient.PatientId, secondDoctor.Id, "2030-01-15T10:00:00")));
        ExpectSingleWinner(sameRace, "Two confirmations of the same request");
        Expect((await FindAsync(db, sameRequestRace)).AppointmentId.HasValue && await db.Appointments.CountAsync() == countBefore + 2,
            "The same-request race must leave only one new appointment.");

        var rejectRace = await Task.WhenAll(
            sendRequest(Route(rejectionRace, "confirm"), admin, "POST", Choice(firstPatient.PatientId, firstDoctor.Id, "2030-01-16T10:00:00")),
            sendRequest(Route(rejectionRace, "reject"), reception, "POST", null));
        ExpectSingleWinner(rejectRace, "Concurrent confirmation and rejection");
        var raceResult = await FindAsync(db, rejectionRace);
        var wasConfirmed = rejectRace[0].Code == 200;
        var expectedCount = countBefore + 2 + (wasConfirmed ? 1 : 0);
        Expect(raceResult.Status == (wasConfirmed ? AppointmentRequestStatus.Confirmed : AppointmentRequestStatus.Rejected) &&
            raceResult.AppointmentId.HasValue == wasConfirmed && await db.Appointments.CountAsync() == expectedCount,
            "A rejection winner must not leave an orphan appointment.");

        var doctorRace = await Task.WhenAll(
            sendRequest(Route(firstDoctorRace, "confirm"), admin, "POST", Choice(firstPatient.PatientId, secondDoctor.Id, "2030-01-17T10:00:00")),
            sendRequest(Route(secondDoctorRace, "confirm"), reception, "POST", Choice(secondPatient.PatientId, secondDoctor.Id, "2030-01-17T10:15:00")));
        ExpectSingleWinner(doctorRace, "Overlapping confirmations for the same doctor");
        var losingRequest = await FindAsync(db, doctorRace[0].Code == 409 ? firstDoctorRace : secondDoctorRace);
        Expect(losingRequest.Status == AppointmentRequestStatus.Pending && losingRequest.AppointmentId is null &&
            await db.Appointments.CountAsync() == expectedCount + 1, "An overlapping race must create only one appointment.");

        var patientRace = await Task.WhenAll(
            sendRequest(Route(firstPatientRace, "confirm"), admin, "POST", Choice(firstPatient.PatientId, firstDoctor.Id, "2030-01-17T11:00:00")),
            sendRequest(Route(secondPatientRace, "confirm"), reception, "POST", Choice(firstPatient.PatientId, secondDoctor.Id, "2030-01-17T11:15:00")));
        ExpectSingleWinner(patientRace, "Overlapping confirmations for the same patient with different doctors");
        var losingPatientRequest = await FindAsync(db, patientRace[0].Code == 409 ? firstPatientRace : secondPatientRace);
        Expect(losingPatientRequest.Status == AppointmentRequestStatus.Pending && losingPatientRequest.AppointmentId is null &&
            await db.Appointments.CountAsync() == expectedCount + 2, "A patient overlap must create only one appointment.");

        var registrationRequest = Pending(now);
        db.AppointmentRequests.Add(registrationRequest);
        await db.SaveChangesAsync();
        using var registered = JsonDocument.Parse(await send("/api/Patient", 200, reception, "POST", new
        {
            registrationRequest.FirstName, registrationRequest.LastName
        }));
        var patientId = registered.RootElement.GetProperty("patientId").GetInt32();
        var registeredPatient = await db.Patients.AsNoTracking().SingleAsync(item => item.PatientId == patientId);
        Expect(registeredPatient.DateOfBirth is null && registeredPatient.Gender is null &&
            registeredPatient.Phone == "" && registeredPatient.Address == "" && registeredPatient.Notes == "",
            "A names-only registration must store null demographics and the usual blank text fields.");

        using var newConfirmation = JsonDocument.Parse(await send(Route(registrationRequest, "confirm"), 200,
            reception, "POST", Choice(patientId, firstDoctor.Id, "2030-01-18T10:00:00")));
        Expect(newConfirmation.RootElement.GetProperty("request").GetProperty("status").GetString() == "Confirmed" &&
            newConfirmation.RootElement.GetProperty("appointment").GetProperty("patientId").GetInt32() == patientId,
            "Staff must be able to confirm an appointment using the newly registered patient.");

        var patientPath = $"/api/Patient/{patientId}";
        using var details = JsonDocument.Parse(await send(patientPath, 200, reception, "GET", null));
        Expect(details.RootElement.GetProperty("dateOfBirth").ValueKind == JsonValueKind.Null &&
            details.RootElement.GetProperty("gender").ValueKind == JsonValueKind.Null,
            "A patient with missing demographics must be readable.");
        var complete = new
        {
            registrationRequest.FirstName, registrationRequest.LastName, dateOfBirth = new DateTime(1990, 2, 3),
            gender = "Female", phone = registrationRequest.PhoneNumber, address = "Test address", notes = "Test notes"
        };
        await send(patientPath, 200, admin, "PUT", complete);
        var updated = await db.Patients.AsNoTracking().SingleAsync(item => item.PatientId == patientId);
        Expect(updated.DateOfBirth == complete.dateOfBirth && updated.Gender == Gender.Female,
            "Staff must be able to add the missing demographics later.");

        using var full = JsonDocument.Parse(await send("/api/Patient", 200, admin, "POST", complete));
        var fullPatient = full.RootElement;
        Expect(fullPatient.GetProperty("firstName").GetString() == complete.FirstName &&
            fullPatient.GetProperty("lastName").GetString() == complete.LastName &&
            fullPatient.GetProperty("dateOfBirth").GetDateTime() == complete.dateOfBirth &&
            fullPatient.GetProperty("gender").GetString() == complete.gender &&
            fullPatient.GetProperty("phone").GetString() == complete.phone &&
            fullPatient.GetProperty("address").GetString() == complete.address &&
            fullPatient.GetProperty("notes").GetString() == complete.notes,
            "Complete patient registration must preserve all supplied fields.");

        foreach (var invalid in new object[]
        {
            new { lastName = "Visitor" },
            new { firstName = "Synthetic" },
            new { firstName = "Synthetic", lastName = "Visitor", dateOfBirth = "not-a-date" },
            new { firstName = "Synthetic", lastName = "Visitor", dateOfBirth = DateTime.Today },
            new { firstName = "Synthetic", lastName = "Visitor", gender = "Unknown" },
            new { firstName = "Synthetic", lastName = "Visitor", gender = 999 }
        })
        {
            await send("/api/Patient", 400, reception, "POST", invalid);
        }
        Console.WriteLine("PASS patient registration with optional demographics and appointment request confirmation.");
        Console.WriteLine("PASS appointment request availability, confirmation, conflicts, atomicity and concurrent transitions.");
    }

    private static AppointmentRequest Pending(DateTimeOffset now) => new()
    {
        FirstName = "Synthetic", LastName = "Visitor", PhoneNumber = "+1 202 555 0142",
        RequestedDateTime = OriginalUtc, CreatedAt = now.UtcDateTime, Status = AppointmentRequestStatus.Pending
    };

    private static Appointment Busy(AppUser doctor, Patient patient, DateTime start) => new()
    {
        DoctorId = doctor.Id, PatientId = patient.PatientId, StartTime = start, EndTime = start.AddMinutes(30),
        Status = AppointmentStatus.Scheduled, Reason = string.Empty, Notes = string.Empty
    };

    private static object Choice(int patientId, string doctorId, string time) =>
        new { patientId, doctorId, appointmentDateTime = time };

    private static string Route(AppointmentRequest request, string action) => $"{Path}/{request.Id}/{action}";

    private static async Task<JsonDocument> AvailabilityAsync(AppointmentRequest request, string token,
        Func<string, int, string?, string, object?, Task<string>> send, string? time = null)
    {
        var url = Route(request, "availability");
        if (time is not null)
            url += "?requestedDateTime=" + Uri.EscapeDataString(time);
        return JsonDocument.Parse(await send(url, 200, token, "GET", null));
    }

    private static Task<AppointmentRequest> FindAsync(ClinicDbContext db, AppointmentRequest request) =>
        db.AppointmentRequests.AsNoTracking().SingleAsync(item => item.Id == request.Id);

    private static void ExpectSingleWinner((int Code, string Content)[] results, string scenario) =>
        Expect(results.Select(result => result.Code).Order().SequenceEqual(new[] { 200, 409 }),
            $"{scenario} must have one success and one conflict. Got {string.Join(", ", results.Select(result => result.Code))}.");

    private static void Expect(bool condition, string message)
    {
        if (!condition)
            throw new InvalidOperationException(message);
    }
}
