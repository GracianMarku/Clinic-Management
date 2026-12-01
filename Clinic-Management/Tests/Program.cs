using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Clinic_Management.AI.Interfaces;
using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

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
await using var app = Clinic_Management.Program.BuildApplication([
    "--urls=http://127.0.0.1:0",
    "--environment=Development",
    "--ConnectionStrings:DefaultConnection=" + connection,
    "--JwtSettings:Key=" + Convert.ToHexString(RandomNumberGenerator.GetBytes(64)),
    "--JwtSettings:Issuer=AuthorizationChecks",
    "--JwtSettings:Audience=AuthorizationChecksClient",
    "--JwtSettings:DurationInMinutes=15",
    "--FileStorage:Path=" + storage,
    "--Logging:LogLevel:Default=Warning",
    "--Logging:EventLog:LogLevel:Default=None"
], services => services.AddSingleton<IAIService>(ai));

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

    async Task<string> Send(string path, int code, string? token = null, string method = "GET", object? body = null)
    {
        using var request = new HttpRequestMessage(new HttpMethod(method), path);
        if (token != null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body != null) request.Content = body as HttpContent ?? JsonContent.Create(body);
        using var response = await http.SendAsync(request);
        var content = await response.Content.ReadAsStringAsync();
        Expect((int)response.StatusCode == code,
            $"{method} {path}: expected {code}, got {(int)response.StatusCode}. {string.Join(", ", response.Headers.WwwAuthenticate)} {content}");
        assertions++;
        return content;
    }

    async Task<string> Login(string email)
    {
        var json = await Send("/api/Auth/login", 200, method: "POST", body: new { email, password });
        return StringProperty(json, "token");
    }

    var firstAccount = new { patientId = first.PatientId, email = "first@example.test", password };
    var secondAccount = new { patientId = second.PatientId, email = "second@example.test", password };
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
    await Send("/api/Auth/patient-accounts", 409, reception, "POST",
        new { patientId = outside.PatientId, email = "outside@example.test", password });
    await Send("/api/Auth/patient-accounts", 403, a, "POST", firstAccount);
    await Send("/api/Auth/patient-accounts", 201, reception, "POST", firstAccount);
    await Send("/api/Auth/patient-accounts", 201, admin, "POST", secondAccount);
    await Send("/api/Auth/patient-accounts", 409, reception, "POST",
        new { patientId = first.PatientId, email = "duplicate@example.test", password });

    var patientA = await Login(firstAccount.email);
    var patientB = await Login(secondAccount.email);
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

    await Send($"/api/users/{doctorB.Id}", 200, admin, "PUT", UserBody(doctorB, UserRole.Receptionist));
    await Send("/api/users/doctors", 401, b);
    await Send($"/api/users/{doctorB.Id}", 200, admin, "PUT", UserBody(doctorB, UserRole.Doctor));
    await Send("/api/users/doctors", 401, b);
    var freshB = await Login(doctorB.Email!);
    await Send($"/api/users/{doctorB.Id}?confirm=true", 204, admin, "DELETE");
    await Send("/api/users/doctors", 401, freshB);
    await Send($"/api/users/{administrator.Id}", 409, admin, "DELETE");
    Console.WriteLine($"Authorization integration checks passed ({assertions} HTTP responses and payload checks).");

    async Task<AppUser> AddUser(UserManager<AppUser> manager, string email, UserRole role)
    {
        var user = new AppUser { Email = email, UserName = email, FullName = role.ToString() };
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

static object VisitBody(Patient patient, AppUser doctor, string status) =>
    new { patientId = patient.PatientId, doctorId = doctor.Id, visitDate = DateTime.UtcNow, status };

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

sealed class RecordingAi : IAIService
{
    public List<string> Prompts { get; } = [];

    public Task<string> GenerateResponseAsync(string prompt, CancellationToken cancellationToken = default)
    {
        Prompts.Add(prompt);
        return Task.FromResult("Synthetic summary");
    }
}
