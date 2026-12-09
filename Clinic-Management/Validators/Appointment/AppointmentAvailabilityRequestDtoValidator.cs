using Clinic_Management.Configurations;
using Clinic_Management.DTOs.Appointment;
using FluentValidation;
using Microsoft.Extensions.Options;

namespace Clinic_Management.Validators.Appointment
{
    public class AppointmentAvailabilityRequestDtoValidator : AbstractValidator<AppointmentAvailabilityRequestDto>
    {
        public AppointmentAvailabilityRequestDtoValidator(IOptions<AppointmentAvailabilitySettings> options)
        {
            var settings = options.Value;

            RuleFor(x => x.DoctorId).NotEmpty().MaximumLength(100);
            RuleFor(x => x.PatientId).GreaterThan(0);
            RuleFor(x => x.FromDate).NotEmpty();
            RuleFor(x => x.ToDate)
                .Cascade(CascadeMode.Stop)
                .NotEmpty()
                .GreaterThanOrEqualTo(x => x.FromDate)
                .Must((request, toDate) => toDate.DayNumber - request.FromDate.DayNumber < settings.MaxSearchDays)
                .WithMessage($"The date range must be at most {settings.MaxSearchDays} days, inclusive.");
            RuleFor(x => x.EndTime)
                .GreaterThan(x => x.StartTime)
                .When(x => x.StartTime.HasValue && x.EndTime.HasValue)
                .WithMessage("EndTime must be after StartTime.");
            RuleFor(x => x.DurationMinutes)
                .GreaterThan(0)
                .LessThanOrEqualTo((int)settings.WorkingDuration.TotalMinutes);
        }
    }
}
