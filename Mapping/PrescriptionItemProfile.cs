using AutoMapper;
using Clinic_Management.DTOs.PrescriptionItem;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class PrescriptionItemProfile : Profile
    {
        public PrescriptionItemProfile()
        {
            CreateMap<CreatePrescriptionItemDto, PrescriptionItem>();
            CreateMap<UpdatePrescriptionItemDto, PrescriptionItem>();
            CreateMap<PrescriptionItem, ReadPrescriptionItemDto>();
        }
    }
}
