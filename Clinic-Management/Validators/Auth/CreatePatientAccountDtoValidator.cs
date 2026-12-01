using Clinic_Management.DTOs.Auth;
using FluentValidation;

namespace Clinic_Management.Validators.Auth;

public sealed class CreatePatientAccountDtoValidator : AbstractValidator<CreatePatientAccountDto>
{
    public CreatePatientAccountDtoValidator()
    {
        RuleFor(dto => dto.PatientId).GreaterThan(0);
        RuleFor(dto => dto.Email).NotEmpty().MaximumLength(256).EmailAddress();
        RuleFor(dto => dto.Password).NotEmpty();
    }
}
