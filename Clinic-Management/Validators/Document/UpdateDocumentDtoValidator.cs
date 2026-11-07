using Clinic_Management.DTOs.Documents;
using FluentValidation;

namespace Clinic_Management.Validators.Document
{
    public class UpdateDocumentDtoValidator : AbstractValidator<UpdateDocumentDto>
    {
        public UpdateDocumentDtoValidator()
        {
            RuleFor(x => x.VisitId)
               .GreaterThan(0).WithMessage("VisitId must be greater than 0.");

            RuleFor(x => x.Type)
                .IsInEnum().WithMessage("Invalid document type.");
        }
    }
}
