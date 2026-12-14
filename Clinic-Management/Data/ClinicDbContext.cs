using Clinic_Management.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Clinic_Management.Data
{
    public class ClinicDbContext : IdentityDbContext<AppUser>
    {
        public  ClinicDbContext(DbContextOptions<ClinicDbContext> options) : base (options) 
            {}

        public DbSet<Patient> Patients { get; set; }
        public DbSet<PatientAllergy> PatientAllergies { get; set; }
        public DbSet<Appointment> Appointments { get; set; }
        public DbSet<AppointmentRequest> AppointmentRequests { get; set; }
        public DbSet<Visit> Visits { get; set; }
        public DbSet<Prescription> Prescriptions { get; set; }
        public DbSet<PrescriptionItem> PrescriptionItems { get; set; }
        public DbSet<Document> Documents { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<AppUser>()
                .HasOne(user => user.Patient)
                .WithOne()
                .HasForeignKey<AppUser>(user => user.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<AppUser>()
                .HasIndex(user => user.PatientId)
                .IsUnique()
                .HasFilter("[PatientId] IS NOT NULL");

            // Patient -> Appointments
            modelBuilder.Entity<Appointment>()
                .HasOne(a => a.Patient)
                .WithMany(p => p.Appointments)
                .HasForeignKey(a => a.PatientId);

            modelBuilder.Entity<AppointmentRequest>(request =>
            {
                request.Property(item => item.FirstName).HasMaxLength(AppointmentRequest.MaxNameLength);
                request.Property(item => item.LastName).HasMaxLength(AppointmentRequest.MaxNameLength);
                request.Property(item => item.PhoneNumber).HasMaxLength(AppointmentRequest.MaxPhoneLength);
                request.Property(item => item.Status).IsConcurrencyToken();
                request.HasIndex(item => new { item.CreatedAt, item.Id }).IsDescending(true, true);
                request.HasIndex(item => new { item.Status, item.CreatedAt, item.Id }).IsDescending(false, true, true);
                request.HasIndex(item => item.AppointmentId).IsUnique().HasFilter("[AppointmentId] IS NOT NULL");
                request.HasOne(item => item.Appointment)
                    .WithOne()
                    .HasForeignKey<AppointmentRequest>(item => item.AppointmentId)
                    .OnDelete(DeleteBehavior.SetNull);
                request.HasOne(item => item.ProcessedByUser)
                    .WithMany()
                    .HasForeignKey(item => item.ProcessedByUserId)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // Patient -> Visits
            modelBuilder.Entity<Visit>()
                .HasOne(v => v.Patient)
                .WithMany(p => p.Visits)
                .HasForeignKey(v => v.PatientId);

            // Patient -> Allergies
            modelBuilder.Entity<PatientAllergy>()
                .HasOne(a => a.Patient)
                .WithMany(p => p.Allergies)
                .HasForeignKey(a => a.PatientId);

            // Visit -> Prescription
            modelBuilder.Entity<Prescription>()
                .HasOne(p => p.Visit)
                .WithMany(v => v.Prescriptions)
                .HasForeignKey(p => p.VisitId);

            // Visit -> Documents
            modelBuilder.Entity<Document>()
                .HasOne(d => d.Visit)
                .WithMany(v => v.Documents)
                .HasForeignKey(d => d.VisitId)
                .OnDelete(DeleteBehavior.Restrict);

            // Patient -> Documents
            modelBuilder.Entity<Document>()
                .HasOne(d => d.Patient)
                .WithMany(p => p.Documents)
                .HasForeignKey(d => d.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            // Prescription -> PrescriptionItem
            modelBuilder.Entity<PrescriptionItem>()
                .HasOne(pi => pi.Prescription)
                .WithMany(p => p.PrescriptionItem)
                .HasForeignKey(pi => pi.PrescriptionId);


            modelBuilder.Entity<Visit>()
            .HasOne(v => v.Appointment)
            .WithOne(a => a.Visit)
            .HasForeignKey<Visit>(v => v.AppointmentId);

        }

    }
}
