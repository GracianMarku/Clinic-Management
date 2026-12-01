using AutoMapper;
using Clinic_Management.DTOs.PatientAllergy;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class PatientAllergyProfile : Profile
    {
        public PatientAllergyProfile()
        {
            CreateMap<CreateAllergyDto, PatientAllergy>()
                .ForMember(a => a.Reaction, opt => opt.NullSubstitute(string.Empty))
                .ForMember(a => a.Severity, opt => opt.NullSubstitute(string.Empty))
                .ForMember(a => a.Notes, opt => opt.NullSubstitute(string.Empty));
            CreateMap<UpdateAllergyDto, PatientAllergy>()
                .ForMember(a => a.Reaction, opt => opt.NullSubstitute(string.Empty))
                .ForMember(a => a.Severity, opt => opt.NullSubstitute(string.Empty))
                .ForMember(a => a.Notes, opt => opt.NullSubstitute(string.Empty));
            CreateMap<PatientAllergy, ReadAllergyDto>();  
        }
    }
}
