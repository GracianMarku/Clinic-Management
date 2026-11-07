using Clinic_Management.DTOs.Appointment;
using FluentValidation;

namespace Clinic_Management.Validators.Appointment
{
    public class CreateAppointmentDtoValidator : AbstractValidator<CreateAppointmentDto>
    {
        public CreateAppointmentDtoValidator()
        {
            RuleFor(x => x.PatientId)
                .GreaterThan(0).WithMessage("PatientId must be greater than 0");

            RuleFor(x => x.DoctorId)
                .NotEmpty().WithMessage("DoctorId is reqiured")
                .MaximumLength(100).WithMessage("DoctorId must not exceed 100 characters");

            RuleFor(x => x.StartTime)
                .NotEmpty().WithMessage("StartTime is required");

            RuleFor(x => x.EndTime)
                .NotEmpty().WithMessage("EndTime is required")
                .GreaterThan(x => x.StartTime).WithMessage("EndTime must be greater than StartTime");

            RuleFor(x => x.Status)
                .IsInEnum().WithMessage("Invalid appointment status.");

        }
    }
}
