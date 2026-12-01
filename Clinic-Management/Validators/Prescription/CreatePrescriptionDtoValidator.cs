using Clinic_Management.DTOs.Prescription;
using FluentValidation;
using Clinic_Management.Validators.PrescriptionItem;

namespace Clinic_Management.Validators.Prescription
{
    public class CreatePrescriptionDtoValidator : AbstractValidator<CreatePrescriptionDto>
    {
        public CreatePrescriptionDtoValidator()
        {
            RuleFor(x => x.VisitId)
                .GreaterThan(0).WithMessage("VisitId must be greater than 0.");

            RuleFor(x => x.Date)
                .NotEmpty().WithMessage("Date is required.");

            RuleForEach(x => x.Items)
                .NotNull().WithMessage("A medication is required.")
                .SetValidator(new PrescriptionMedicationDtoValidator());
        }
    }
}
