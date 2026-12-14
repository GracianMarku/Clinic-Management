using System.Text.RegularExpressions;
using Clinic_Management.DTOs.AppointmentRequests;
using Clinic_Management.Entities;
using FluentValidation;

namespace Clinic_Management.Validators.AppointmentRequests;

public class CreateAppointmentRequestDtoValidator : AbstractValidator<CreateAppointmentRequestDto>
{
    private static readonly Regex PhonePattern = new(
        @"\A\+?(?:[0-9]|\([0-9]+\))(?:[ .-]?(?:[0-9]|\([0-9]+\)))*\z", RegexOptions.NonBacktracking);

    public CreateAppointmentRequestDtoValidator()
    {
        RuleFor(dto => dto.FirstName).Cascade(CascadeMode.Stop)
            .NotEmpty()
            .Must(name => name.Trim().Length <= AppointmentRequest.MaxNameLength)
            .WithMessage($"First name must be at most {AppointmentRequest.MaxNameLength} characters.");
        RuleFor(dto => dto.LastName).Cascade(CascadeMode.Stop)
            .NotEmpty()
            .Must(name => name.Trim().Length <= AppointmentRequest.MaxNameLength)
            .WithMessage($"Last name must be at most {AppointmentRequest.MaxNameLength} characters.");
        RuleFor(dto => dto.PhoneNumber).Cascade(CascadeMode.Stop)
            .NotEmpty()
            .Must(BeValidPhoneNumber)
            .WithMessage("Enter a phone number with 7 to 15 digits and an optional international prefix.");
        RuleFor(dto => dto.RequestedDateTime).Cascade(CascadeMode.Stop)
            .NotEmpty()
            .Must(value => value.Kind is DateTimeKind.Unspecified or DateTimeKind.Utc)
            .WithMessage("Enter the preferred date and time in clinic local time without an offset, or use UTC with Z.");
    }

    private static bool BeValidPhoneNumber(string value)
    {
        var number = value.Trim();
        return number.Length <= AppointmentRequest.MaxPhoneLength
            && PhonePattern.IsMatch(number)
            && number.Count(char.IsAsciiDigit) is >= 7 and <= 15;
    }
}

public class AppointmentRequestQueryDtoValidator : AbstractValidator<AppointmentRequestQueryDto>
{
    public AppointmentRequestQueryDtoValidator()
    {
        RuleFor(dto => dto.Page).GreaterThan(0);
        RuleFor(dto => dto.PageSize).InclusiveBetween(1, 100);
        RuleFor(dto => dto.Status).IsInEnum();
    }
}

public class ConfirmAppointmentRequestDtoValidator : AbstractValidator<ConfirmAppointmentRequestDto>
{
    public ConfirmAppointmentRequestDtoValidator()
    {
        RuleFor(dto => dto.PatientId).GreaterThan(0);
        RuleFor(dto => dto.DoctorId).NotEmpty().MaximumLength(100);
        RuleFor(dto => dto.AppointmentDateTime).Cascade(CascadeMode.Stop)
            .NotEmpty()
            .Must(value => value.Kind is DateTimeKind.Unspecified or DateTimeKind.Utc)
            .WithMessage("Enter the appointment date and time in clinic local time without an offset, or use UTC with Z.");
    }
}
