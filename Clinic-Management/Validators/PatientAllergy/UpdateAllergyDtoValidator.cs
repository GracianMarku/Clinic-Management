using Clinic_Management.DTOs.PatientAllergy;
using FluentValidation;

namespace Clinic_Management.Validators.PatientAllergy
{
    public class UpdateAllergyDtoValidator : AbstractValidator<UpdateAllergyDto>
    {
        public UpdateAllergyDtoValidator()
        {
            RuleFor(x => x.PatientId)
                .GreaterThan(0).WithMessage("PatientId must be greater than 0.");

            RuleFor(x => x.Allergen)
                .NotEmpty().WithMessage("Allergen is required.")
                .MaximumLength(100).WithMessage("Allergen must not exceed 100 characters.");

            RuleFor(x => x.Reaction)
                .MaximumLength(200).WithMessage("Reaction must not exceed 200 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.Reaction));

            RuleFor(x => x.Severity)
                .MaximumLength(100).WithMessage("Severity must not exceed 100 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.Severity));
        }
    }
}
