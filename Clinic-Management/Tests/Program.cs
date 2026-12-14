using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Clinic_Management.AI.Interfaces;
using Clinic_Management.Data;
using Clinic_Management.DTOs.AI;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

if (args is ["--appointment-checks"])
{
    await AIAppointmentLanguageChecks.RunMockedAsync();
    return;
}
if (args is ["--ollama-checks"])
{
    await OllamaChecks.RunAsync();
    return;
}
if (args is ["--medical-document-checks"])
{
    await MedicalDocumentProcessingChecks.RunAsync();
    return;
}
if (args is ["--medical-ai-checks"])
{
    await MedicalAIChecks.RunAsync();
    return;
}
if (args is ["--openai-smoke", var syntheticAudioPath])
{
    Environment.ExitCode = await AIAppointmentLanguageChecks.RunLiveAsync(syntheticAudioPath);
    return;
}

if (args.Length != 1)
    throw new ArgumentException("Pass the name of a test SQL Server that allows creating disposable databases.");

const string draftMarker = "OTHER_DOCTOR_PRIVATE_DRAFT";
var runId = Guid.NewGuid().ToString("N");
var password = Guid.NewGuid().ToString("N") + "9";
var storage = Path.Combine(AppContext.BaseDirectory, "authorization-files-" + runId);
var connection = new SqlConnectionStringBuilder
{
    DataSource = args[0],
    InitialCatalog = "ClinicAuthorizationTest_" + runId,
    IntegratedSecurity = true,
    TrustServerCertificate = true,
    ConnectTimeout = 5
}.ConnectionString;
var ai = new RecordingAi();
var clock = new AppointmentAvailabilityChecks.FixedClock();
await using var app = Clinic_Management.Program.BuildApplication([
    "--contentRoot=" + AppContext.BaseDirectory,
    "--urls=http://127.0.0.1:0",
    "--environment=Development",
    "--ConnectionStrings:DefaultConnection=" + connection,
    "--JwtSettings:Key=" + Convert.ToHexString(RandomNumberGenerator.GetBytes(64)),
    "--JwtSettings:Issuer=AuthorizationChecks",
    "--JwtSettings:Audience=AuthorizationChecksClient",
    "--JwtSettings:DurationInMinutes=15",
    "--OpenAI:MaxTranscriptionUploadBytes=" + AIAppointmentTranscriptionChecks.UploadLimit,
    "--FileStorage:Path=" + storage,
    "--Logging:LogLevel:Default=Warning",
    "--Logging:EventLog:LogLevel:Default=None"
], services =>
{
    services.AddSingleton<IAIService>(ai);
    services.AddSingleton<TimeProvider>(clock);
    services.AddHttpClient(nameof(IOllamaService)).ConfigurePrimaryHttpMessageHandler(() => new UnexpectedOllamaHandler());
});

var createdDatabase = false;
var started = false;
try
{
    using var setup = app.Services.CreateScope();
    var db = setup.ServiceProvider.GetRequiredService<ClinicDbContext>();
    createdDatabase = await db.Database.EnsureCreatedAsync();
    Expect(createdDatabase, "A new synthetic database must be created.");
    await IdentitySeeder.SeedRolesAsync(setup.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>());
    var users = setup.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
    var administrator = await AddUser(users, "admin@example.test", UserRole.Admin);
    var doctorA = await AddUser(users, "doctor-a@example.test", UserRole.Doctor);
    var doctorB = await AddUser(users, "doctor-b@example.test", UserRole.Doctor);
    var receptionist = await AddUser(users, "reception@example.test", UserRole.Receptionist);

    var first = AddPatient("First");
    var second = AddPatient("Second");
    var shared = AddPatient("Shared");
    var outside = AddPatient("Outside");
    db.AddRange(first, second, shared, outside);
    var firstVisit = AddVisit(first, doctorA, VisitStatus.Completed);
    var secondVisit = AddVisit(second, doctorB, VisitStatus.Completed);
    var sharedVisit = AddVisit(shared, doctorA, VisitStatus.Completed);
    var draft = AddVisit(shared, doctorB, VisitStatus.Draft, draftMarker);
    db.AddRange(firstVisit, secondVisit, sharedVisit, draft);
    var active = AddAppointment(shared, doctorB, AppointmentStatus.Scheduled, DateTime.UtcNow.AddDays(1));
    var checkIn = AddAppointment(first, doctorA, AppointmentStatus.CheckedIn, DateTime.UtcNow.AddDays(2));
    db.AddRange(active, checkIn,
        AddAppointment(outside, doctorA, AppointmentStatus.Cancelled, DateTime.UtcNow.AddDays(3)),
        AddAppointment(outside, doctorB, AppointmentStatus.NoShow, DateTime.UtcNow.AddDays(4)),
        AddAppointment(outside, doctorA, AppointmentStatus.Scheduled, DateTime.UtcNow.AddDays(-1)));
    var prescription = new Prescription { Visit = firstVisit, Date = DateTime.UtcNow.Date, Notes = "Internal prescription note" };
    var secondPrescription = new Prescription { Visit = secondVisit, Date = DateTime.UtcNow.Date };
    var draftPrescription = new Prescription { Visit = draft, Date = DateTime.UtcNow.Date };
    db.AddRange(prescription, secondPrescription, draftPrescription);
    await db.SaveChangesAsync();

    await app.StartAsync();
    started = true;
    using var http = new HttpClient { BaseAddress = new Uri(app.Urls.Single()) };
    var assertions = 0;

    async Task<(int Code, string Content)> SendRequest(string path, string? token, string method, object? body)
    {
        using var request = new HttpRequestMessage(new HttpMethod(method), path);
        if (token != null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body != null) request.Content = body as HttpContent ?? JsonContent.Create(body);
        using var response = await http.SendAsync(request);
        var content = await response.Content.ReadAsStringAsync();
        return ((int)response.StatusCode, content);
    }

    async Task<string> Send(string path, int code, string? token = null, string method = "GET", object? body = null)
    {
        var response = await SendRequest(path, token, method, body);
        Expect(response.Code == code, $"{method} {path}: expected {code}, got {response.Code}. {response.Content}");
        assertions++;
        return response.Content;
    }

    async Task<string> Login(string email)
    {
        var json = await Send("/api/Auth/login", 200, method: "POST", body: new { email, password });
        return StringProperty(json, "token");
    }

    var firstAccount = new { patientId = first.PatientId, email = "first@example.test", password };
    var secondAccount = new { patientId = second.PatientId, email = "second@example.test", password };
    var outsideAccount = new { patientId = outside.PatientId, email = "outside@example.test", password };
    const string patientAccounts = "/api/Auth/patient-accounts";
    var outsideAccountStatus = $"{patientAccounts}/{outside.PatientId}";
    await Send("/api/Patient", 401);
    await Send("/api/Auth/register", 401, method: "POST",
        body: new { email = "invalid@example.test", password, role = "Admin", fullName = "Invalid" });
    await Send("/api/Auth/patient-accounts", 401, method: "POST", body: firstAccount);
    var admin = await Login(administrator.Email!);
    var a = await Login(doctorA.Email!);
    var b = await Login(doctorB.Email!);
    var reception = await Login(receptionist.Email!);
    await Send("/api/Patient", 401, "invalid-token");
    Expect(Ids(await Send("/api/Patient", 200, admin), "patientId").Count == 4, "Admin patient access.");
    Expect(Ids(await Send("/api/Patient", 200, a), "patientId").SetEquals([first.PatientId, shared.PatientId]), "Doctor A patient scope.");
    Expect(Ids(await Send("/api/Patient", 200, b), "patientId").SetEquals([second.PatientId, shared.PatientId]), "Doctor B patient scope.");
    await Send($"/api/Patient/{outside.PatientId}", 404, a);
    await Send($"/api/Visit/{draft.VisitId}", 404, a);
    await Send($"/api/Visit/{sharedVisit.VisitId}", 200, b);
    await Send($"/api/Visit?id={sharedVisit.VisitId}", 403, b, "DELETE");
    await Send($"/api/Prescription/{draftPrescription.PrescriptionId}", 404, a);
    await Send($"/api/Appointment/{active.AppointmentId}", 404, a);
    await Send("/api/Appointment", 403, a, "POST", new { });
    await Send("/api/Visit", 404, a, "POST", VisitBody(outside, doctorA, "Completed"));
    await Send("/api/Visit", 403, a, "POST", VisitBody(first, doctorB, "Draft"));
    await Send($"/api/Visit/{firstVisit.VisitId}", 403, a, "PUT", VisitBody(shared, doctorA, "Completed"));
    await Send("/api/users", 403, reception);
    await Send("/api/users/doctors", 200, reception);
    await Send("/api/Visit", 403, reception);
    await Send("/api/Prescription", 403, reception);
    await Send("/api/PatientAllergy", 403, reception);
    Expect(!(await Send($"/api/Patient/{first.PatientId}", 200, reception)).Contains("Confidential"),
        "Reception must not receive patient notes.");
    var appointmentView = await Send($"/api/Appointment/{active.AppointmentId}", 200, reception);
    Expect(!appointmentView.Contains("Confidential"), "Reception must not receive appointment notes.");
    await Send($"/api/Patient/{first.PatientId}", 403, reception, "DELETE");
    await Send("/api/Auth/register", 403, admin, "POST",
        new { email = "bypass@example.test", password, role = "Patient", fullName = "Bypass" });
    await Send($"/api/users/{doctorB.Id}", 403, admin, "PUT", UserBody(doctorB, UserRole.Patient));
    async Task CheckAccountStatus(string path, string token, string? email)
    {
        using var json = JsonDocument.Parse(await Send(path, 200, token));
        var account = json.RootElement;
        Expect(account.EnumerateObject().Count() == 2 &&
            account.GetProperty("exists").GetBoolean() == (email != null) &&
            account.GetProperty("email").GetString() == email, "Account status must expose only existence and registered email.");
    }

    await Send(outsideAccountStatus, 401);
    await Send(outsideAccountStatus, 403, a);
    await Send($"{patientAccounts}/{int.MaxValue}", 404, admin);
    await CheckAccountStatus(outsideAccountStatus, reception, null);
    await Send(patientAccounts, 400, admin, "POST", new { outsideAccount.patientId, email = "invalid", password });
    await Send(patientAccounts, 400, admin, "POST", new { outsideAccount.patientId, outsideAccount.email, password = "short" });
    await Send(patientAccounts, 404, admin, "POST", new { patientId = int.MaxValue, outsideAccount.email, password });
    await Send(patientAccounts, 201, reception, "POST", outsideAccount);
    await CheckAccountStatus(outsideAccountStatus, reception, outsideAccount.email);
    await CheckAccountStatus(outsideAccountStatus, await Login(administrator.Email!), outsideAccount.email);
    var outsideLogin = await Send("/api/Auth/login", 200, method: "POST", body: new { outsideAccount.email, password });
    Expect(StringProperty(outsideLogin, "role") == "Patient", "Provisioned account must have the Patient role.");
    var outsideToken = StringProperty(outsideLogin, "token");
    await Send(outsideAccountStatus, 403, outsideToken);
    Expect(Ids(await Send("/api/me/visits", 200, outsideToken), "visitId").Count == 0, "No visits must produce an empty portal list.");
    Expect(Ids(await Send("/api/me/prescriptions", 200, outsideToken), "prescriptionId").Count == 0,
        "No prescriptions must produce an empty portal list.");

    await Send(patientAccounts, 403, a, "POST", firstAccount);
    await Send(patientAccounts, 409, admin, "POST", new { firstAccount.patientId, outsideAccount.email, password });
    await Send(patientAccounts, 201, reception, "POST", firstAccount);
    await Send(patientAccounts, 201, admin, "POST", secondAccount);
    await CheckAccountStatus($"{patientAccounts}/{first.PatientId}", admin, firstAccount.email);
    await Send(patientAccounts, 409, reception, "POST",
        new { patientId = first.PatientId, email = "duplicate@example.test", password });

    var patientA = await Login(firstAccount.email);
    var patientB = await Login(secondAccount.email);
    await AppointmentRequestChecks.RunAsync(db, receptionist.Id, admin, reception, a, patientA, Send, SendRequest);
    Expect(Ids(await Send("/api/me/visits", 200, patientA), "visitId").SetEquals([firstVisit.VisitId]), "Patient A visit scope.");
    var patientVisit = await Send($"/api/me/visits/{firstVisit.VisitId}", 200, patientA);
    Expect(!patientVisit.Contains("diagnosis") && !patientVisit.Contains("Confidential"), "Portal must omit internal visit fields.");
    await Send($"/api/me/visits/{firstVisit.VisitId}", 404, patientB);
    await Send($"/api/me/visits/{draft.VisitId}", 404, patientA);
    await Send("/api/Visit", 403, patientA, "POST", new { });
    await Send("/api/users", 403, patientA);
    await Send("/api/Document", 403, patientA);
    await Send("/api/PatientAllergy", 403, patientA);

    var rx = $"/api/Prescription/{prescription.PrescriptionId}";
    var portalRx = $"/api/me/prescriptions/{prescription.PrescriptionId}";
    await Send(portalRx, 404, patientA);
    await Send(rx + "/release", 404, b, "POST");
    await Send($"/api/Prescription/{draftPrescription.PrescriptionId}/release", 409, b, "POST");
    await Send(rx + "/release", 409, a, "POST");
    await Send("/api/PrescriptionItem", 201, a, "POST",
        new { prescriptionId = prescription.PrescriptionId, medicationName = "Baseline", dose = "1 mg",
            frequency = "daily", duration = "1 day" });
    await Send(rx + "/release", 200, a, "POST");
    await Send(portalRx, 404, patientB);
    Expect(!(await Send(portalRx, 200, patientA)).Contains("Internal prescription note"), "Portal must omit prescription notes.");
    var item = new { prescriptionId = prescription.PrescriptionId, medicationName = "Synthetic", dose = "1 mg",
        frequency = "daily", duration = "1 day", instructions = "Example" };
    var itemId = NumberProperty(await Send("/api/PrescriptionItem", 201, a, "POST", item), "prescriptionItemId");
    await Send(portalRx, 404, patientA);
    await Send(rx + "/release", 200, admin, "POST");
    Expect(NumberProperty(await Send(portalRx, 200, patientA), "prescriptionId") == prescription.PrescriptionId, "Released portal detail.");
    await Send($"/api/PrescriptionItem/{itemId}", 200, a, "PUT", item);
    await Send(portalRx, 404, patientA);
    await Send(rx + "/release", 200, a, "POST");
    await Send($"/api/PrescriptionItem?id={itemId}", 204, a, "DELETE");
    await Send(portalRx, 404, patientA);
    await Send(rx + "/release", 200, a, "POST");
    await Send($"/api/Prescription?id={prescription.PrescriptionId}", 200, a, "PUT",
        new { visitId = firstVisit.VisitId, date = prescription.Date, notes = "Adjusted" });
    await Send(portalRx, 404, patientA);
    await Send(rx + "/release", 200, a, "POST");
    await Send($"/api/Visit/{firstVisit.VisitId}", 200, a, "PUT", VisitBody(first, doctorA, "Draft"));
    await Send(portalRx, 404, patientA);
    await Send($"/api/me/visits/{firstVisit.VisitId}", 404, patientA);
    await Send($"/api/Visit/{firstVisit.VisitId}", 200, a, "PUT", VisitBody(first, doctorA, "Completed"));
    await Send(portalRx, 404, patientA);

    var uploaded = await Send("/api/Document", 201, reception, "POST", Upload(first.PatientId));
    using (var receipt = JsonDocument.Parse(uploaded))
        Expect(receipt.RootElement.EnumerateObject().Count() == 2, "Reception upload receipt must be limited.");
    var document = NumberProperty(uploaded, "documentId");
    await Send("/api/Document", 403, reception, "POST", Upload(first.PatientId, firstVisit.VisitId));
    foreach (var action in new[] { "download", "preview" })
    {
        await Send($"/api/Document/{document}/{action}", 200, a);
        await Send($"/api/Document/{document}/{action}", 404, b);
        await Send($"/api/Document/{document}/{action}", 403, reception);
        await Send($"/api/Document/{document}/{action}", 401);
    }
    await Send($"/api/Document/{document}/analyze", 404, b, "POST");
    await Send($"/api/Document/{document}/analyze", 403, reception, "POST");
    await Send($"/api/Document/{document}/analyze", 403, patientA, "POST");
    await Send($"/api/Document/{document}/analyze", 401, null, "POST");
    await Send("/api/Document", 404, a, "POST", Upload(outside.PatientId));
    var summary = $"/api/patients/{shared.PatientId}/ai-summary";
    await Send(summary, 403, reception, "POST", new { });
    await Send(summary, 403, patientA, "POST", new { });
    await Send($"/api/patients/{outside.PatientId}/ai-summary", 404, a, "POST", new { });
    Expect(ai.Prompts.Count == 0, "Denied summaries must not reach AI.");
    await Send(summary, 200, a, "POST", new { });
    Expect(ai.Prompts.Count == 1 && !ai.Prompts[0].Contains(draftMarker), "AI must exclude another doctor's draft.");
    await Send($"/api/Appointment/{active.AppointmentId}/cancel", 200, reception, "POST");
    await Send($"/api/Patient/{shared.PatientId}", 404, b);
    await Send($"/api/Patient/{shared.PatientId}", 200, a);
    await Send("/api/ai/test", 403, reception, "POST");
    await Send("/api/ai/test", 200, admin, "POST");

    // Appointment status actions and availability.
    var slot = DateTime.UtcNow.AddDays(8);
    var appointmentBody = AppointmentBody(first, doctorB, slot);
    var booked = await Send("/api/Appointment", 201, reception, "POST", appointmentBody);
    Expect(StringProperty(booked, "status") == "Scheduled", "New appointments must be scheduled.");
    var appointmentId = NumberProperty(booked, "appointmentId");
    var booking = $"/api/Appointment/{appointmentId}";
    await Send(booking + "/check-in", 403, b, "POST");
    await Send(booking + "/no-show", 403, patientA, "POST");
    var edited = await Send(booking, 200, admin, "PUT", appointmentBody);
    Expect(StringProperty(edited, "status") == "Scheduled", "Generic edits must ignore the supplied status.");
    await Send("/api/Appointment", 409, reception, "POST", AppointmentBody(second, doctorB, slot));
    await Send("/api/Appointment", 409, reception, "POST", AppointmentBody(first, doctorA, slot));
    await Send($"/api/users/{doctorB.Id}?confirm=true", 409, admin, "DELETE");
    await Send($"/api/users/{doctorB.Id}", 409, admin, "PUT", UserBody(doctorB, UserRole.Receptionist));
    var cancelled = await Send(booking + "/cancel", 200, reception, "POST");
    Expect(StringProperty(cancelled, "status") == "Cancelled", "Cancellation status.");
    await Send(booking + "/cancel", 200, reception, "POST");
    await Send(booking + "/check-in", 409, reception, "POST");
    await Send(booking, 409, admin, "PUT", AppointmentBody(first, doctorB, slot.AddDays(1)));
    await Send("/api/Visit", 409, admin, "POST", new { appointmentId, visitDate = slot, status = "Draft" });

    var rebooked = await Send("/api/Appointment", 201, reception, "POST", appointmentBody);
    var rebookedId = NumberProperty(rebooked, "appointmentId");
    var noShowPath = $"/api/Appointment/{rebookedId}";
    var noShow = await Send(noShowPath + "/no-show", 200, reception, "POST");
    Expect(StringProperty(noShow, "status") == "NoShow", "No-show status.");
    await Send(noShowPath + "/cancel", 409, reception, "POST");
    await Send("/api/Visit", 409, admin, "POST", new { appointmentId = rebookedId, visitDate = slot, status = "Draft" });
    var moveFrom = slot.AddHours(2);
    var moved = await Send("/api/Appointment", 201, admin, "POST", AppointmentBody(first, doctorB, moveFrom));
    var movedId = NumberProperty(moved, "appointmentId");
    var linkedPath = $"/api/Appointment/{movedId}";
    await Send(linkedPath, 200, admin, "PUT", appointmentBody);

    // Linked creation, duplicate requests and lifecycle.
    var visitDate = slot.AddMinutes(15);
    var linkedDraft = new { appointmentId = movedId, visitDate, status = "Draft" };
    await Send("/api/Visit", 409, b, "POST", linkedDraft);
    var checkedIn = await Send(linkedPath + "/check-in", 200, reception, "POST");
    Expect(StringProperty(checkedIn, "status") == "CheckedIn", "Patient check-in status.");
    await Send(linkedPath + "/check-in", 200, admin, "POST");
    await Send(linkedPath + "/no-show", 409, reception, "POST");
    await Send("/api/Visit", 404, a, "POST", linkedDraft);
    await Send("/api/Visit", 403, reception, "POST", linkedDraft);
    await Send("/api/Visit", 409, admin, "POST",
        new { appointmentId = movedId, patientId = second.PatientId, visitDate, status = "Draft" });
    await Send("/api/Visit", 409, b, "POST",
        new { appointmentId = movedId, doctorId = doctorA.Id, visitDate, status = "Draft" });

    var concurrent = await Task.WhenAll(
        SendRequest("/api/Visit", b, "POST", linkedDraft),
        SendRequest("/api/Visit", admin, "POST", linkedDraft));
    Expect(concurrent.Select(result => result.Code).Order().SequenceEqual([201, 409]),
        "Concurrent visit creation must yield one visit and one conflict. " +
        string.Join(" | ", concurrent.Select(result => $"{result.Code}: {result.Content}")));
    assertions += concurrent.Length;
    var linked = concurrent.Single(result => result.Code == 201).Content;
    var linkedId = NumberProperty(linked, "visitId");
    Expect(NumberProperty(linked, "patientId") == first.PatientId && StringProperty(linked, "doctorId") == doctorB.Id,
        "Linked visit must derive patient and doctor from its appointment.");
    Expect(DateTimeOffset.Parse(StringProperty(linked, "visitDate")).UtcDateTime == visitDate, "Adjusted visit date is preserved.");
    var linkedAppointment = await Send(linkedPath, 200, reception);
    Expect(StringProperty(linkedAppointment, "status") == "CheckedIn" && NumberProperty(linkedAppointment, "visitId") == linkedId,
        "A linked draft must leave the appointment checked in and expose its visit ID.");
    await Send("/api/Visit", 409, b, "POST", linkedDraft);
    await Send(linkedPath + "/cancel", 409, reception, "POST");
    await Send(linkedPath + "/no-show", 409, reception, "POST");
    await Send(linkedPath, 409, admin, "PUT", AppointmentBody(first, doctorB, moveFrom));
    await Send($"/api/Visit/{linkedId}", 404, a);
    await Send($"/api/Visit/{linkedId}", 409, b, "PUT", VisitBody(first, doctorB, "Draft"));
    await Send($"/api/Visit/{linkedId}", 200, b, "PUT", VisitBody(first, doctorB, "Completed", movedId));
    Expect(StringProperty(await Send(linkedPath, 200, reception), "status") == "Completed", "Visit completion synchronizes appointment.");
    await Send($"/api/Visit?id={linkedId}", 409, b, "DELETE");
    await Send("/api/Visit", 409, admin, "POST", linkedDraft);

    // Batch medication validation, persistence, ownership and release.
    var prescriptionIds = Ids(await Send("/api/Prescription", 200, admin), "prescriptionId");
    var itemIds = Ids(await Send("/api/PrescriptionItem", 200, admin), "prescriptionItemId");
    var invalidBatch = new { visitId = linkedId, date = DateTime.UtcNow.Date,
        items = new[] { MedicationBody("Batch A"), MedicationBody("Batch B", "") } };
    await Send("/api/Prescription", 400, b, "POST", invalidBatch);
    var duplicateBatch = new { visitId = linkedId, date = DateTime.UtcNow.Date,
        items = new[] { MedicationBody("Batch A"), MedicationBody(" batch A ") } };
    await Send("/api/Prescription", 409, b, "POST", duplicateBatch);
    Expect(Ids(await Send("/api/Prescription", 200, admin), "prescriptionId").SetEquals(prescriptionIds) &&
        Ids(await Send("/api/PrescriptionItem", 200, admin), "prescriptionItemId").SetEquals(itemIds),
        "Invalid batches must persist neither a prescription nor any items.");

    var batch = new { visitId = linkedId, date = DateTime.UtcNow.Date,
        items = new[] { MedicationBody(" Batch A "), MedicationBody("Batch B") } };
    await Send("/api/Prescription", 403, a, "POST", batch);
    var batchId = NumberProperty(await Send("/api/Prescription", 201, b, "POST", batch), "prescriptionId");
    var batchRx = $"/api/Prescription/{batchId}";
    var portalBatch = $"/api/me/prescriptions/{batchId}";
    await Send(batchRx + "/release", 200, b, "POST");
    await Send(portalBatch, 404, patientB);
    using (var portalDetails = JsonDocument.Parse(await Send(portalBatch, 200, patientA)))
    {
        var medications = portalDetails.RootElement.GetProperty("items").EnumerateArray().ToArray();
        Expect(medications.Select(row => row.GetProperty("medicationName").GetString()).SequenceEqual(["batch a", "batch b"]),
            "The released prescription must include both normalized medications.");
        var batchItemId = medications[0].GetProperty("prescriptionItemId").GetInt32();
        await Send($"/api/PrescriptionItem/{batchItemId}", 409, admin, "PUT",
            new { prescriptionId = secondPrescription.PrescriptionId, medicationName = "Batch A", dose = "1 mg",
                frequency = "daily", duration = "1 day" });
    }
    await Send($"/api/Prescription?id={batchId}", 409, admin, "PUT", new { visitId = secondVisit.VisitId, date = batch.date });
    await Send($"/api/Visit/{linkedId}", 200, b, "PUT", VisitBody(first, doctorB, "Draft", movedId));
    Expect(StringProperty(await Send(linkedPath, 200, reception), "status") == "CheckedIn", "Reopening restores check-in.");
    await Send(portalBatch, 404, patientA);
    await Send(batchRx + "/release", 409, b, "POST");
    await Send($"/api/Visit?id={linkedId}", 409, b, "DELETE");
    await Send($"/api/Visit/{linkedId}", 200, b, "PUT", VisitBody(first, doctorB, "Completed", movedId));
    await Send(portalBatch, 404, patientA);

    var directBooking = await Send("/api/Appointment", 201, admin, "POST", AppointmentBody(first, doctorA, slot.AddDays(2)));
    var directAppointmentId = NumberProperty(directBooking, "appointmentId");
    var directPath = $"/api/Appointment/{directAppointmentId}";
    await Send(directPath + "/check-in", 200, admin, "POST");
    var direct = await Send("/api/Visit", 201, admin, "POST",
        new { appointmentId = directAppointmentId, visitDate, status = "Completed" });
    var directId = NumberProperty(direct, "visitId");
    Expect(StringProperty(await Send(directPath, 200, a), "status") == "Completed", "Creating a completed visit synchronizes the appointment.");
    await Send($"/api/Visit/{directId}", 200, a, "PUT", VisitBody(first, doctorA, "Draft", directAppointmentId));
    await Send($"/api/Visit?id={directId}", 204, a, "DELETE");
    using (var record = JsonDocument.Parse(await Send(directPath, 200, a)))
    {
        Expect(record.RootElement.GetProperty("status").GetString() == "CheckedIn" &&
            record.RootElement.GetProperty("visitId").ValueKind == JsonValueKind.Null, "Deleting a linked draft frees the visit link.");
    }
    await Send(directPath + "/cancel", 200, reception, "POST");

    // A doctor may work on an Admin-assigned walk-in draft without inheriting patient history.
    var walkInId = NumberProperty(await Send("/api/Visit", 201, admin, "POST", VisitBody(outside, doctorB, "Draft")), "visitId");
    await Send($"/api/Visit/{walkInId}", 200, b);
    await Send($"/api/Visit/{walkInId}", 404, a);
    var historyId = NumberProperty(await Send("/api/Visit", 201, admin, "POST", VisitBody(outside, doctorA, "Completed")), "visitId");
    await Send($"/api/Visit/{historyId}", 404, b);
    await Send($"/api/Patient/{outside.PatientId}", 404, b);
    await Send("/api/Visit", 404, b, "POST", new { patientId = outside.PatientId, visitDate, status = "Draft" });
    await Send($"/api/Visit/{walkInId}", 409, admin, "PUT", VisitBody(outside, doctorB, "Draft", movedId));
    await Send($"/api/Visit/{walkInId}", 200, b, "PUT", VisitBody(outside, doctorB, "Draft"));
    await Send($"/api/users/{doctorB.Id}", 409, admin, "PUT", UserBody(doctorB, UserRole.Receptionist));
    await Send($"/api/users/{doctorB.Id}?confirm=true", 409, admin, "DELETE");
    await Send($"/api/Visit/{walkInId}", 200, b, "PUT", VisitBody(outside, doctorB, "Completed"));
    var unlinked = await Send("/api/Visit", 201, b, "POST", new { patientId = outside.PatientId, visitDate, status = "Draft" });
    Expect(StringProperty(unlinked, "doctorId") == doctorB.Id, "An unlinked doctor visit defaults to the authenticated doctor.");
    await Send($"/api/Visit?id={NumberProperty(unlinked, "visitId")}", 204, b, "DELETE");
    await Send($"/api/Visit/{draft.VisitId}", 200, b, "PUT", VisitBody(shared, doctorB, "Completed"));

    await Send($"/api/users/{doctorB.Id}", 200, admin, "PUT", UserBody(doctorB, UserRole.Receptionist));
    await Send("/api/users/doctors", 401, b);
    await Send($"/api/users/{doctorB.Id}", 200, admin, "PUT", UserBody(doctorB, UserRole.Doctor));
    await Send("/api/users/doctors", 401, b);
    var freshB = await Login(doctorB.Email!);
    await Send($"/api/users/{doctorB.Id}?confirm=true", 204, admin, "DELETE");
    await Send("/api/users/doctors", 401, freshB);
    await Send($"/api/Visit/{walkInId}", 200, admin);
    await Send(linkedPath, 200, admin);
    await Send($"/api/users/{administrator.Id}", 409, admin, "DELETE");
    var availabilityDoctor = await AddUser(users, "availability@example.test", UserRole.Doctor, "Art Gashi");
    await AppointmentAvailabilityChecks.RunAsync(setup.ServiceProvider, db, availabilityDoctor, doctorA, receptionist,
        first, second, admin, reception, a, patientA, Send);

    var otherAvailabilityDoctor = await AddUser(users, "other-availability@example.test", UserRole.Doctor, "Art Gashi Krasniqi");
    var accentDoctor = await AddUser(users, "accent-availability@example.test", UserRole.Doctor, "Çlirim Dervishi");
    first.FirstName = "Arta";
    var otherBesim = AddPatient("Besim");
    otherBesim.DateOfBirth = new DateTime(1993, 4, 6);
    db.Patients.AddRange(AddPatient("Besim"), otherBesim);
    await db.SaveChangesAsync();
    await AIAppointmentChecks.RunAsync(ai, db, availabilityDoctor, otherAvailabilityDoctor, accentDoctor, first,
        admin, reception, a, patientA, Send);
    await AIAppointmentBookingChecks.RunAsync(ai, db, availabilityDoctor, first, admin, reception, a, patientA,
        Send, SendRequest);
    await AIAppointmentTranscriptionChecks.RunAsync(ai, db, admin, reception, a, patientA, Send);
    var naturalDoctor = await AddUser(users, "natural-appointments@example.test", UserRole.Doctor, "Arben Krasniqi");
    var nikoll = AddPatient("Nikoll");
    nikoll.LastName = "Toma";
    var john = AddPatient("John");
    john.LastName = "Doe";
    db.Patients.AddRange(nikoll, john);
    await db.SaveChangesAsync();
    clock.UtcNow = new(2026, 12, 10, 9, 0, 0, TimeSpan.Zero);
    await AIAppointmentLanguageChecks.RunIntegrationAsync(ai, db, naturalDoctor.Id, reception, Send);
    clock.UtcNow = new(2030, 1, 7, 9, 7, 0, TimeSpan.Zero);
    await AppointmentRequestConfirmationChecks.RunAsync(db, clock.UtcNow, doctorA, availabilityDoctor,
        await users.GetUsersInRoleAsync(nameof(UserRole.Doctor)), receptionist, first, second,
        admin, reception, a, patientA, Send, SendRequest);
    Console.WriteLine($"Authorization integration checks passed ({assertions} HTTP responses and payload checks).");

    async Task<AppUser> AddUser(UserManager<AppUser> manager, string email, UserRole role, string? fullName = null)
    {
        var user = new AppUser { Email = email, UserName = email, FullName = fullName ?? role.ToString() };
        Expect((await manager.CreateAsync(user, password)).Succeeded, "Create synthetic user.");
        Expect((await manager.AddToRoleAsync(user, role.ToString())).Succeeded, "Assign synthetic role.");
        return user;
    }
}
finally
{
    if (started) await app.StopAsync();
    if (createdDatabase)
    {
        using var cleanup = app.Services.CreateScope();
        await cleanup.ServiceProvider.GetRequiredService<ClinicDbContext>().Database.EnsureDeletedAsync();
    }
    if (Directory.Exists(storage))
    {
        foreach (var file in Directory.EnumerateFiles(storage)) File.Delete(file);
        Directory.Delete(storage);
    }
}

static void Expect(bool condition, string message)
{
    if (!condition) throw new InvalidOperationException(message);
}

static Patient AddPatient(string name) => new()
{
    FirstName = name, LastName = "Test", DateOfBirth = new DateTime(1990, 1, 1), Gender = Gender.Male,
    Phone = "", Address = "", Notes = "Confidential"
};

static Visit AddVisit(Patient patient, AppUser doctor, VisitStatus status, string notes = "Confidential") =>
    new() { Patient = patient, DoctorId = doctor.Id, Status = status, VisitDate = DateTime.UtcNow, Diagnosis = notes };

static Appointment AddAppointment(Patient patient, AppUser doctor, AppointmentStatus status, DateTime start) =>
    new() { Patient = patient, DoctorId = doctor.Id, Status = status, StartTime = start, EndTime = start.AddHours(1),
        Notes = "Confidential", Reason = "Confidential" };

static object VisitBody(Patient patient, AppUser doctor, string status, int? appointmentId = null) =>
    new { patientId = patient.PatientId, doctorId = doctor.Id, appointmentId, visitDate = DateTime.UtcNow, status };

static object AppointmentBody(Patient patient, AppUser doctor, DateTime startTime) =>
    new { patientId = patient.PatientId, doctorId = doctor.Id, startTime, endTime = startTime.AddHours(1),
        status = "Completed", reason = "Test appointment", notes = "" };

static object MedicationBody(string medicationName, string dose = "1 mg") =>
    new { medicationName, dose, frequency = "daily", duration = "1 day" };

static object UserBody(AppUser user, UserRole role) => new { email = user.Email, fullName = user.FullName, role = role.ToString() };

static MultipartFormDataContent Upload(int patientId, int? visitId = null)
{
    var form = new MultipartFormDataContent();
    form.Add(new StringContent(patientId.ToString()), "PatientId");
    if (visitId.HasValue) form.Add(new StringContent(visitId.ToString()!), "VisitId");
    form.Add(new StringContent("Report"), "Type");
    form.Add(new ByteArrayContent("%PDF-1.4 synthetic fixture"u8.ToArray()), "File", "test.pdf");
    return form;
}

static int NumberProperty(string json, string name)
{
    using var document = JsonDocument.Parse(json);
    return document.RootElement.GetProperty(name).GetInt32();
}

static string StringProperty(string json, string name)
{
    using var document = JsonDocument.Parse(json);
    return document.RootElement.GetProperty(name).GetString()!;
}

static HashSet<int> Ids(string json, string name)
{
    using var document = JsonDocument.Parse(json);
    return document.RootElement.EnumerateArray().Select(row => row.GetProperty(name).GetInt32()).ToHashSet();
}

sealed class UnexpectedOllamaHandler : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
        throw new InvalidOperationException("An authorization check unexpectedly reached Ollama.");
}

sealed class RecordingAi : IAIService
{
    public List<string> Prompts { get; } = [];
    public List<(string Message, DateTimeOffset ClinicNow)> AppointmentCommands { get; } = [];
    public Func<AppointmentCommandIntentDto?>? AppointmentIntent { get; set; }
    public List<(string FileName, string? Language, long Length, long Position, bool CanBeCanceled)> TranscriptionCalls { get; } = [];
    public Func<string>? Transcription { get; set; }


    public Task<string> GenerateResponseAsync(string prompt, CancellationToken cancellationToken = default)
    {
        Prompts.Add(prompt);
        return Task.FromResult("Synthetic summary");
    }

    public Task<AppointmentCommandIntentDto?> ExtractAppointmentIntentAsync(
        string message, DateTimeOffset clinicNow, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        AppointmentCommands.Add((message, clinicNow));
        return Task.FromResult(AppointmentIntent!());
    }

    public Task<string> TranscribeAudioAsync(
        Stream audio, string fileName, string? language, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        TranscriptionCalls.Add((fileName, language, audio.Length, audio.Position, cancellationToken.CanBeCanceled));
        return Task.FromResult(Transcription!());
    }
}
