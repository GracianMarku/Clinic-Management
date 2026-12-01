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

            Include(new PrescriptionMedicationDtoValidator());

        }
    }
}
