using Clinic_Management.DTOs.PrescriptionItem;
using FluentValidation;

namespace Clinic_Management.Validators.PrescriptionItem;

public class PrescriptionMedicationDtoValidator : AbstractValidator<PrescriptionMedicationDto>
{
    public PrescriptionMedicationDtoValidator()
    {
        RuleFor(item => item.MedicationName)
            .NotEmpty().WithMessage("Medication name is required.")
            .MaximumLength(200).WithMessage("Medication name must not exceed 200 characters.");

        RuleFor(item => item.Dose)
            .NotEmpty().WithMessage("Dose is required.")
            .MaximumLength(100).WithMessage("Dose must not exceed 100 characters.");

        RuleFor(item => item.Frequency)
            .NotEmpty().WithMessage("Frequency is required.")
            .MaximumLength(100).WithMessage("Frequency must not exceed 100 characters.");

        RuleFor(item => item.Duration)
            .NotEmpty().WithMessage("Duration is required.")
            .MaximumLength(100).WithMessage("Duration must not exceed 100 characters.");
    }
}
