using AutoMapper;
using Clinic_Management.DTOs.Appointment;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class AppointmentProfile : Profile
    {
        public AppointmentProfile() 
        {
            CreateMap<CreateAppointmentDto, Appointment>().ReverseMap();
            CreateMap<UpdateAppointmentDto, Appointment>();
            CreateMap<Appointment, ReadAppointmentDto>();
        }
    }
}
