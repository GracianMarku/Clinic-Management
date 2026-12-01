using Clinic_Management.DTOs.Visit;
using FluentValidation;

namespace Clinic_Management.Validators.Visit
{
    public class CreateVisitDtoValidator : AbstractValidator<CreateVisitDto>
    {
        public CreateVisitDtoValidator()
        {
            RuleFor(x => x.PatientId)
                .NotNull().WithMessage("PatientId is required without an appointment.")
                .When(x => !x.AppointmentId.HasValue);

            RuleFor(x => x.PatientId)
                .GreaterThan(0).WithMessage("PatientId must be greater than 0.")
                .When(x => x.PatientId.HasValue);

            RuleFor(x => x.DoctorId)
                .MaximumLength(100).WithMessage("DoctorId must not exceed 100 characters.");

            RuleFor(x => x.AppointmentId)
                .GreaterThan(0).WithMessage("AppointmentId must be greater than 0.")
                .When(x => x.AppointmentId.HasValue);

            RuleFor(x => x.VisitDate)
                .NotEmpty().WithMessage("VisitDate is required.");

            RuleFor(x => x.Status)
                .IsInEnum().WithMessage("Invalid visit status.");

            RuleFor(x => x.Complaint)
                .MaximumLength(1000).WithMessage("Complaint must not exceed 1000 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.Complaint));

            RuleFor(x => x.Anamnesis)
                .MaximumLength(2000).WithMessage("Anamnesis must not exceed 2000 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.Anamnesis));

            RuleFor(x => x.PhysicalExam)
                .MaximumLength(2000).WithMessage("PhysicalExam must not exceed 2000 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.PhysicalExam));

            RuleFor(x => x.Diagnosis)
                .MaximumLength(1000).WithMessage("Diagnosis must not exceed 1000 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.Diagnosis));

            RuleFor(x => x.TreatmentPlan)
                .MaximumLength(2000).WithMessage("TreatmentPlan must not exceed 2000 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.TreatmentPlan));

            RuleFor(x => x.Temperature)
                .InclusiveBetween(30, 45).WithMessage("Temperature must be between 30 and 45.")
                .When(x => x.Temperature.HasValue);

            RuleFor(x => x.BloodPressure)
                .MaximumLength(20).WithMessage("BloodPressure must not exceed 20 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.BloodPressure));

            RuleFor(x => x.HeartRate)
                .InclusiveBetween(20, 250).WithMessage("HeartRate must be between 20 and 250.")
                .When(x => x.HeartRate.HasValue);

            RuleFor(x => x.SpO2)
                .InclusiveBetween(0, 100).WithMessage("SpO2 must be between 0 and 100.")
                .When(x => x.SpO2.HasValue);
        }
    }
}

