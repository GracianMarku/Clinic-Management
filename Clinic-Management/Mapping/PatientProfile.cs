using AutoMapper;
using Clinic_Management.DTOs.Patients;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class PatientProfile : Profile
    {
       public PatientProfile()
        {
            CreateMap<CreatePatientDto, Patient>();
            CreateMap<UpdatePatientDto, Patient>();
            CreateMap<Patient, ReadPatientDto>();
        }
    }
}
