using Clinic_Management.DTOs.AI;
using FluentValidation;

namespace Clinic_Management.Validators.AI;

public class AIAppointmentCommandRequestDtoValidator : AbstractValidator<AIAppointmentCommandRequestDto>
{
    public AIAppointmentCommandRequestDtoValidator()
    {
        RuleFor(request => request.Message).NotEmpty().MaximumLength(500);
    }
}
