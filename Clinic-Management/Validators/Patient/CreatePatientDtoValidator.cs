using Clinic_Management.DTOs.Patients;
using FluentValidation;

namespace Clinic_Management.Validators.Patient
{
    public class CreatePatientDtoValidator : AbstractValidator<CreatePatientDto>
    {
        public CreatePatientDtoValidator()
        {
            RuleFor(x => x.FirstName)
                .NotEmpty().WithMessage("First name is required")
                .MaximumLength(100).WithMessage("First name must not exceed 100 characters");

            RuleFor(x => x.LastName)
                .NotEmpty().WithMessage("Last name is required")
                .MaximumLength(100).WithMessage("Last name must not exceed 100 charasters");

            RuleFor(x => x.DateOfBirth)
                .LessThan(DateTime.Today).WithMessage("Date of birth cannot be today or in the future");

            RuleFor(x => x.Gender)
                .IsInEnum().WithMessage("Gender is invalid");

            RuleFor(x => x.Phone)
                .MaximumLength(30).WithMessage("Phone must not exceed 30 characters")
                .When(x => !string.IsNullOrWhiteSpace(x.Phone));

            RuleFor(x => x.Notes)
                .MaximumLength(500).WithMessage("Notes must not exceed 500 characters")
                .When(x => !string.IsNullOrWhiteSpace(x.Notes));
        }
    }
}
