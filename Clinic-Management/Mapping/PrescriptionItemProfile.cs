using AutoMapper;
using Clinic_Management.DTOs.PrescriptionItem;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class PrescriptionItemProfile : Profile
    {
        public PrescriptionItemProfile()
        {
            CreateMap<PrescriptionMedicationDto, PrescriptionItem>()
                .ForMember(item => item.MedicationName,
                    options => options.MapFrom(dto => PrescriptionItem.NormalizeMedicationName(dto.MedicationName)));
            CreateMap<CreatePrescriptionItemDto, PrescriptionItem>().IncludeBase<PrescriptionMedicationDto, PrescriptionItem>();
            CreateMap<UpdatePrescriptionItemDto, PrescriptionItem>().IncludeBase<PrescriptionMedicationDto, PrescriptionItem>();
            CreateMap<PrescriptionItem, ReadPrescriptionItemDto>();
        }
    }
}
