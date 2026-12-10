using System.Text.Json;
using Clinic_Management.Configurations;
using Clinic_Management.Data;
using Clinic_Management.DTOs.Appointment;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Services.Implementations;
using Microsoft.Extensions.Options;

internal static class AppointmentAvailabilityChecks
{
    internal sealed class FixedClock : TimeProvider
    {
        internal DateTimeOffset UtcNow { get; set; } = new(2030, 1, 7, 9, 7, 0, TimeSpan.Zero);

        public override DateTimeOffset GetUtcNow() => UtcNow;
    }

    internal static async Task RunAsync(IServiceProvider services, ClinicDbContext db, AppUser doctor, AppUser otherDoctor,
        AppUser receptionist, Patient patient, Patient otherPatient, string adminToken, string receptionToken,
        string doctorToken, string patientToken,
        Func<string, int, string?, string, object?, Task<string>> send)
    {
        // Winter fixtures are UTC. The clinic opens at 07:00 UTC in January.
        var tuesday = new DateTime(2030, 1, 8, 7, 0, 0, DateTimeKind.Utc);
        db.Appointments.AddRange(
            Busy(doctor, otherPatient, AppointmentStatus.Scheduled, tuesday.AddMinutes(-30), 60),
            Busy(doctor, otherPatient, AppointmentStatus.CheckedIn, tuesday.AddHours(1), 60),
            Busy(doctor, patient, AppointmentStatus.Completed, tuesday.AddMinutes(90), 60),
            Busy(doctor, patient, AppointmentStatus.Cancelled, tuesday.AddHours(3), 30),
            Busy(doctor, patient, AppointmentStatus.NoShow, tuesday.AddMinutes(210), 30),
            Busy(otherDoctor, patient, AppointmentStatus.Scheduled, tuesday.AddMinutes(135), 60),
            Busy(otherDoctor, otherPatient, AppointmentStatus.Scheduled, tuesday.AddHours(4), 60),
            Busy(doctor, otherPatient, AppointmentStatus.Scheduled, tuesday.AddMinutes(525), 75),
            Busy(doctor, otherPatient, AppointmentStatus.Scheduled, tuesday.AddDays(1).AddHours(-1), 11 * 60),
            Busy(doctor, patient, AppointmentStatus.Scheduled, new DateTime(2030, 7, 1, 6, 0, 0, DateTimeKind.Utc), 30));
        await db.SaveChangesAsync();

        string Url(string from, string to, string extra = "") =>
            $"/api/Appointment/availability?doctorId={doctor.Id}&fromDate={from}&toDate={to}{extra}";

        async Task<(DateTimeOffset Start, DateTimeOffset End)[]> Slots(string url, string token)
        {
            using var json = JsonDocument.Parse(await send(url, 200, token, "GET", null));
            return json.RootElement.EnumerateArray().Select(slot =>
            {
                Expect(slot.EnumerateObject().Count() == 2, "Slots expose only start and end timestamps.");
                var start = slot.GetProperty("startTime");
                var end = slot.GetProperty("endTime");
                Expect(start.GetString()!.Contains('+') && end.GetString()!.Contains('+'),
                    "Clinic timestamps carry explicit offsets.");
                return (start.GetDateTimeOffset(), end.GetDateTimeOffset());
            }).ToArray();
        }

        async Task CheckStarts(string url, string token, params string[] expected)
        {
            var slots = await Slots(url, token);
            Expect(slots.Select(slot => TimeOnly.FromDateTime(slot.Start.DateTime).ToString("HH:mm")).SequenceEqual(expected),
                $"Unexpected clinic-local starts for {url}.");
        }

        var freeUrl = Url("2030-01-10", "2030-01-10");
        Expect((await Slots(freeUrl, adminToken)).Length == 35, "A free nine-hour workday offers 35 default slots.");
        var filtered = await Slots(freeUrl + "&startTime=08%3A05&endTime=09%3A10&durationMinutes=45", receptionToken);
        Expect(filtered.Length == 1 && filtered[0].Start.Hour == 8 && filtered[0].Start.Minute == 15 &&
            filtered[0].End - filtered[0].Start == TimeSpan.FromMinutes(45),
            "Filters preserve the opening-time grid and require the whole duration to fit.");
        Expect(filtered[0].Start.Offset == TimeSpan.FromHours(1) && filtered[0].Start.UtcDateTime.Hour == 7,
            "January slot uses the clinic winter offset and the corresponding UTC instant.");

        var partial = Url("2030-01-08", "2030-01-08", "&endTime=13:00");
        await CheckStarts(partial, receptionToken, "08:30", "10:30", "10:45", "11:00", "11:15", "11:30",
            "11:45", "12:00", "12:15", "12:30");
        await CheckStarts(partial + $"&patientId={patient.PatientId}", receptionToken,
            "08:30", "11:15", "11:30", "11:45", "12:00", "12:15", "12:30");
        await CheckStarts(Url("2030-01-08", "2030-01-08", "&startTime=16:00"), receptionToken, "16:00", "16:15");
        await CheckStarts(Url("2030-01-09", "2030-01-09"), receptionToken);
        await CheckStarts(Url("2030-01-12", "2030-01-13"), receptionToken);
        await CheckStarts(Url("2030-01-04", "2030-01-04"), receptionToken);
        await CheckStarts(Url("2030-01-07", "2030-01-07", "&endTime=11:00"), receptionToken, "10:15", "10:30");

        var summer = await Slots(Url("2030-07-01", "2030-07-01", "&endTime=09:00"), receptionToken);
        Expect(summer.Length == 1 && summer[0].Start.Hour == 8 && summer[0].Start.Minute == 30 &&
            summer[0].Start.Offset == TimeSpan.FromHours(2) && summer[0].Start.UtcDateTime.Hour == 6,
            "The morning UTC booking blocks the correct clinic-local times under the summer offset.");

        await send(freeUrl, 401, null, "GET", null);
        await send(freeUrl, 403, doctorToken, "GET", null);
        await send(freeUrl, 403, patientToken, "GET", null);
        await send(Url("2030-01-07", "2030-02-05"), 200, receptionToken, "GET", null);
        await send(Url("2030-01-07", "2030-02-06"), 400, receptionToken, "GET", null);
        await send(Url("2030-01-08", "2030-01-07"), 400, receptionToken, "GET", null);
        await send($"/api/Appointment/availability?doctorId={doctor.Id}", 400, receptionToken, "GET", null);
        await send(freeUrl + "&durationMinutes=0", 400, receptionToken, "GET", null);
        await send(freeUrl + "&durationMinutes=541", 400, receptionToken, "GET", null);
        await send(freeUrl + "&startTime=11:00&endTime=10:00", 400, receptionToken, "GET", null);
        await send(freeUrl + "&patientId=0", 400, receptionToken, "GET", null);
        await send(freeUrl + "&patientId=" + int.MaxValue, 404, receptionToken, "GET", null);
        await send(freeUrl.Replace(doctor.Id, "unknown", StringComparison.Ordinal), 404, receptionToken, "GET", null);
        await send(freeUrl.Replace(doctor.Id, receptionist.Id, StringComparison.Ordinal), 400, receptionToken, "GET", null);

        // Allow Sunday hours around the clock change to exercise both DST edge cases.
        var transitionService = ActivatorUtilities.CreateInstance<AppointmentService>(services,
            Options.Create(new AppointmentAvailabilitySettings
            {
                WorkingDays = [DayOfWeek.Sunday], StartTime = new TimeOnly(1, 30), EndTime = new TimeOnly(4, 0),
                TimeZoneId = "Europe/Belgrade", DefaultDurationMinutes = 30, SlotCadenceMinutes = 15, MaxSearchDays = 30
            }));
        foreach (var transitionDate in new[] { new DateOnly(2030, 3, 31), new DateOnly(2030, 10, 27) })
        {
            var slots = await transitionService.GetAvailabilityAsync(new AppointmentAvailabilityRequestDto
            {
                DoctorId = doctor.Id, FromDate = transitionDate, ToDate = transitionDate
            });
            Expect(slots.Select(slot => TimeOnly.FromDateTime(slot.StartTime.DateTime))
                .SequenceEqual([new TimeOnly(3, 0), new TimeOnly(3, 15), new TimeOnly(3, 30)]),
                "Slots with nonexistent or ambiguous local endpoints are excluded.");
        }

        var outsideHours = DateTime.UtcNow.Date.AddDays(7);
        object ManualBooking(DateTime start) => new
        {
            doctorId = doctor.Id, patientId = patient.PatientId, startTime = start, endTime = start.AddMinutes(30),
            reason = "", notes = ""
        };
        using var created = JsonDocument.Parse(await send("/api/Appointment", 201, receptionToken, "POST", ManualBooking(outsideHours)));
        var appointmentId = created.RootElement.GetProperty("appointmentId").GetInt32();
        await send($"/api/Appointment/{appointmentId}", 200, receptionToken, "PUT", ManualBooking(outsideHours.AddDays(1)));
    }

    private static Appointment Busy(AppUser doctor, Patient patient, AppointmentStatus status, DateTime startUtc, int durationMinutes) =>
        new()
        {
            DoctorId = doctor.Id, PatientId = patient.PatientId, Status = status,
            StartTime = startUtc, EndTime = startUtc.AddMinutes(durationMinutes),
            Reason = "Private fixture", Notes = "Private fixture"
        };

    private static void Expect(bool condition, string message)
    {
        if (!condition) throw new InvalidOperationException(message);
    }
}
