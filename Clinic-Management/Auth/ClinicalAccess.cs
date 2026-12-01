using System.Security.Claims;
using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Microsoft.EntityFrameworkCore;

namespace Clinic_Management.Auth;

public sealed class ClinicalAccess(ClinicDbContext db, IHttpContextAccessor http)
{
    private ClaimsPrincipal? User => http.HttpContext?.User;
    public string UserId => User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new UnauthorizedAccessException();
    public bool IsAdmin => User?.IsInRole(nameof(UserRole.Admin)) == true;
    public bool IsDoctor => User?.IsInRole(nameof(UserRole.Doctor)) == true;
    public bool IsReceptionist => User?.IsInRole(nameof(UserRole.Receptionist)) == true;

    public IQueryable<Patient> Patients(bool includeReception = false)
    {
        if (IsAdmin || (includeReception && IsReceptionist)) return db.Patients;
        if (!IsDoctor) return db.Patients.Where(_ => false);

        var doctorId = UserId;
        var now = DateTime.UtcNow;
        return db.Patients.Where(patient =>
            patient.Appointments.Any(a => a.DoctorId == doctorId && a.EndTime > now &&
                (a.Status == AppointmentStatus.Scheduled || a.Status == AppointmentStatus.CheckedIn)) ||
            patient.Visits.Any(v => v.DoctorId == doctorId && v.Status == VisitStatus.Completed));
    }

    public IQueryable<Appointment> Appointments()
    {
        if (IsAdmin || IsReceptionist) return db.Appointments;
        if (!IsDoctor) return db.Appointments.Where(_ => false);
        var doctorId = UserId;
        return db.Appointments.Where(a => a.DoctorId == doctorId);
    }

    public IQueryable<Visit> Visits(bool completedHistory = false)
    {
        if (IsAdmin) return db.Visits;
        if (!IsDoctor) return db.Visits.Where(_ => false);
        var doctorId = UserId;
        var patients = Patients();
        return db.Visits.Where(v =>
            (v.Status == VisitStatus.Completed && patients.Any(p => p.PatientId == v.PatientId)) ||
            (!completedHistory && v.Status == VisitStatus.Draft && v.DoctorId == doctorId));
    }

    public IQueryable<Prescription> Prescriptions(bool completedHistory = false)
    {
        var visits = Visits(completedHistory);
        return db.Prescriptions.Where(p => visits.Any(v => v.VisitId == p.VisitId));
    }

    public IQueryable<PrescriptionItem> PrescriptionItems()
    {
        var prescriptions = Prescriptions();
        return db.PrescriptionItems.Where(i => prescriptions.Any(p => p.PrescriptionId == i.PrescriptionId));
    }

    public IQueryable<PatientAllergy> Allergies()
    {
        var patients = Patients();
        return db.PatientAllergies.Where(a => patients.Any(p => p.PatientId == a.PatientId));
    }

    public IQueryable<Document> Documents()
    {
        if (IsAdmin) return db.Documents;
        var patients = Patients();
        var visits = Visits();
        return db.Documents.Where(d => patients.Any(p => p.PatientId == d.PatientId) &&
            (d.VisitId == null || visits.Any(v => v.VisitId == d.VisitId && v.PatientId == d.PatientId)));
    }

    public IQueryable<Visit> PatientPortalVisits()
    {
        if (User?.IsInRole(nameof(UserRole.Patient)) != true) return db.Visits.Where(_ => false);
        var userId = UserId;
        return db.Visits.Where(v => v.Status == VisitStatus.Completed &&
            db.Users.Any(user => user.Id == userId && user.PatientId == v.PatientId));
    }

    public IQueryable<Prescription> PatientPortalPrescriptions()
    {
        var visits = PatientPortalVisits();
        return db.Prescriptions.Where(p => p.ReleasedAt != null && p.ReleasedByUserId != null &&
            visits.Any(v => v.VisitId == p.VisitId));
    }

    public async Task RequirePatientAsync(int id, CancellationToken ct)
    {
        if (!await Patients().AnyAsync(p => p.PatientId == id, ct))
            throw new KeyNotFoundException("Patient not found.");
    }

    public void RequireVisitOwner(Visit visit)
    {
        if (!IsAdmin && (!IsDoctor || !string.Equals(visit.DoctorId, UserId, StringComparison.Ordinal)))
            throw new ForbiddenOperationException();
    }
}

