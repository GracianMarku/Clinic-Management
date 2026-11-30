using Clinic_Management.DTOs.PrescriptionItem;
using FluentValidation;

namespace Clinic_Management.Validators.PrescriptionItem
{
    public class CreatePrescriptionItemDtoValidator : AbstractValidator<CreatePrescriptionItemDto>
    {
        public CreatePrescriptionItemDtoValidator()
        {
            RuleFor(x => x.PrescriptionId)
                .GreaterThan(0).WithMessage("PrescriptionId must be greater than 0.");

            RuleFor(x => x.MedicationName)
                .NotEmpty().WithMessage("Medication name is required.")
                .MaximumLength(200).WithMessage("Medication name must not exceed 200 characters.");

            RuleFor(x => x.Dose)
                .NotEmpty().WithMessage("Dose is required.")
                .MaximumLength(100).WithMessage("Dose must not exceed 100 characters.");

            RuleFor(x => x.Frequency)
                .NotEmpty().WithMessage("Frequency is required.")
                .MaximumLength(100).WithMessage("Frequency must not exceed 100 characters.");

            RuleFor(x => x.Duration)
                .NotEmpty().WithMessage("Duration is required.")
                .MaximumLength(100).WithMessage("Duration must not exceed 100 characters.");

        }
    }
}
