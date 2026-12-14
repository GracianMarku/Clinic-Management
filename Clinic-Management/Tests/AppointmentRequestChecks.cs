using System.Text.Json;
using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Microsoft.EntityFrameworkCore;

internal static class AppointmentRequestChecks
{
    private const string Path = "/api/appointment-requests";
    private const string PreferredLocalTime = "2030-01-08T10:15:00";
    private const string PhoneNumber = "+383 (44) 123-456";

    internal static async Task RunAsync(
        ClinicDbContext db, string receptionistId, string admin, string reception, string doctor, string patient,
        Func<string, int, string?, string, object?, Task<string>> send,
        Func<string, string?, string, object?, Task<(int Code, string Content)>> sendRequest)
    {
        var patientCount = await db.Patients.CountAsync();
        var appointmentCount = await db.Appointments.CountAsync();
        var preferredUtc = new DateTime(2030, 1, 8, 9, 15, 0, DateTimeKind.Utc);

        await send(Path, 400, null, "POST", new
        {
            firstName = " ",
            lastName = "Example",
            phoneNumber = "letters",
            requestedDateTime = PreferredLocalTime
        });
        foreach (var invalidTime in new[]
        {
            "2030-01-07T10:00:00", // In the past in the fixture's clinic time zone.
            "2030-01-08T16:45:00", // Default duration would extend beyond closing.
            "2030-01-08T10:10:00", // Off the clinic's slot cadence.
            "2030-02-06T10:15:00", // After the configured inclusive horizon.
            "2030-01-12T10:15:00", // Saturday.
            "invalid-date"
        })
        {
            await send(Path, 400, null, "POST", Submission(invalidTime));
        }
        await send(Path, 400, null, "POST", new
        {
            firstName = "Demo",
            lastName = "Example",
            phoneNumber = PhoneNumber,
            requestedDateTime = PreferredLocalTime,
            status = "Confirmed",
            appointmentId = 1
        });

        using var receipt = JsonDocument.Parse(await send(Path, 201, null, "POST", Submission(PreferredLocalTime)));
        var id = receipt.RootElement.GetProperty("id").GetInt32();
        Expect(receipt.RootElement.EnumerateObject().Count() == 3 &&
            receipt.RootElement.GetProperty("status").GetString() == "Pending" &&
            receipt.RootElement.GetProperty("createdAt").GetDateTime() == new DateTime(2030, 1, 7, 9, 7, 0, DateTimeKind.Utc),
            "The public receipt must contain only the ID, server-assigned status and creation time.");

        using var secondReceipt = JsonDocument.Parse(await send(Path, 201, null, "POST", Submission("2030-01-08T09:15:00Z")));
        var secondId = secondReceipt.RootElement.GetProperty("id").GetInt32();
        Expect(await db.AppointmentRequests.CountAsync() == 2 &&
            await db.AppointmentRequests.CountAsync(request => request.RequestedDateTime == preferredUtc) == 2 &&
            await db.Patients.CountAsync() == patientCount && await db.Appointments.CountAsync() == appointmentCount,
            "Requests must occupy no appointment slot and create no patient or appointment.");
        await send(Path, 429, null, "POST", Submission(PreferredLocalTime));

        var detailsPath = $"{Path}/{id}";
        foreach (var (token, expectedStatus) in new[] { ((string?)null, 401), (doctor, 403), (patient, 403) })
        {
            await send(Path, expectedStatus, token, "GET", null);
            await send(detailsPath, expectedStatus, token, "GET", null);
            await send(detailsPath + "/reject", expectedStatus, token, "POST", null);
        }
        await send(Path + "?status=Unknown", 400, reception, "GET", null);
        await send(Path + "?pageSize=101", 400, reception, "GET", null);

        using var page = JsonDocument.Parse(await send(Path + "?page=1&pageSize=1&status=Pending", 200, admin, "GET", null));
        Expect(page.RootElement.GetProperty("total").GetInt32() == 2 &&
            page.RootElement.GetProperty("items").GetArrayLength() == 1 &&
            page.RootElement.GetProperty("items")[0].GetProperty("id").GetInt32() == secondId,
            "Pagination must sort tied creation times by newest ID.");
        using var secondPage = JsonDocument.Parse(await send(Path + "?page=2&pageSize=1&status=Pending", 200, reception, "GET", null));
        Expect(secondPage.RootElement.GetProperty("items")[0].GetProperty("id").GetInt32() == id,
            "The second page must show the earlier request.");

        using var details = JsonDocument.Parse(await send(detailsPath, 200, reception, "GET", null));
        var record = details.RootElement;
        Expect(record.GetProperty("firstName").GetString() == "Demo" &&
            record.GetProperty("lastName").GetString() == "Example" &&
            record.GetProperty("phoneNumber").GetString() == PhoneNumber &&
            record.GetProperty("requestedDateTime").GetDateTime() is { Kind: DateTimeKind.Utc } requested && requested == preferredUtc &&
            record.GetProperty("appointmentId").ValueKind == JsonValueKind.Null,
            "Staff details must include trimmed input, the UTC timestamp, and no linked appointment.");

        using var rejected = JsonDocument.Parse(await send(detailsPath + "/reject", 200, reception, "POST", null));
        Expect(rejected.RootElement.GetProperty("status").GetString() == "Rejected" &&
            rejected.RootElement.GetProperty("processedByUserId").GetString() == receptionistId &&
            rejected.RootElement.GetProperty("processedAt").GetDateTime().Kind == DateTimeKind.Utc,
            "Rejection must record the staff member and UTC processing time.");
        await send(detailsPath + "/reject", 409, admin, "POST", null);

        var race = await Task.WhenAll(
            sendRequest($"{Path}/{secondId}/reject", admin, "POST", null),
            sendRequest($"{Path}/{secondId}/reject", reception, "POST", null));
        Expect(race.Select(result => result.Code).Order().SequenceEqual(new[] { 200, 409 }),
            "Competing rejections must have exactly one success.");
        using var rejectedPage = JsonDocument.Parse(await send(Path + "?status=Rejected", 200, reception, "GET", null));
        Expect(rejectedPage.RootElement.GetProperty("total").GetInt32() == 2, "Status filtering must reflect both rejections.");

        var confirmed = new AppointmentRequest
        {
            FirstName = "Already",
            LastName = "Confirmed",
            PhoneNumber = PhoneNumber,
            RequestedDateTime = preferredUtc,
            Status = AppointmentRequestStatus.Confirmed,
            CreatedAt = preferredUtc,
            ProcessedAt = preferredUtc,
            ProcessedByUserId = receptionistId,
            AppointmentId = await db.Appointments.Select(appointment => appointment.AppointmentId).FirstAsync()
        };
        db.AppointmentRequests.Add(confirmed);
        await db.SaveChangesAsync();
        await send($"{Path}/{confirmed.Id}/reject", 409, reception, "POST", null);
        Console.WriteLine("PASS public appointment requests, clinic schedule, privacy, pagination, authorization, rate limiting and rejection.");
    }

    private static object Submission(string time) =>
        new { firstName = " Demo ", lastName = " Example ", phoneNumber = $" {PhoneNumber} ", requestedDateTime = time };

    private static void Expect(bool condition, string message)
    {
        if (!condition)
            throw new InvalidOperationException(message);
    }
}
