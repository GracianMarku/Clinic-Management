using AutoMapper;
using Clinic_Management.DTOs.Prescription;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class PrescriptionProfile : Profile
    {
        public PrescriptionProfile()
        {
            CreateMap<CreatePrescriptionDto, Prescription>()
                .ForMember(prescription => prescription.PrescriptionItem, options => options.MapFrom(dto => dto.Items));
            CreateMap<UpdatePrescriptionDto, Prescription>();
            CreateMap<Prescription, ReadPrescriptionDto>();
        }
    }
}
