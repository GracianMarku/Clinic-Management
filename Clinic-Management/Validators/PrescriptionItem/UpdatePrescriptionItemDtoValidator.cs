using Clinic_Management.DTOs.PrescriptionItem;
using FluentValidation;

namespace Clinic_Management.Validators.PrescriptionItem
{
    public class UpdatePrescriptionItemDtoValidator : AbstractValidator<UpdatePrescriptionItemDto>
    {
        public UpdatePrescriptionItemDtoValidator()
        {
            RuleFor(x => x.PrescriptionId)
                .GreaterThan(0).WithMessage("PrescriptionId must be greater than 0.");

            Include(new PrescriptionMedicationDtoValidator());
        }
    }
}
