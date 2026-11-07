using AutoMapper;
using Clinic_Management.DTOs.PatientAllergy;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class PatientAllergyProfile : Profile
    {
        public PatientAllergyProfile()
        {
            CreateMap<CreateAllergyDto, PatientAllergy>();
            CreateMap<UpdateAllergyDto, PatientAllergy>();
            CreateMap<PatientAllergy, ReadAllergyDto>();  
        }
    }
}
