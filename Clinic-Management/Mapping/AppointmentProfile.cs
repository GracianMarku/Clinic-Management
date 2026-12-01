using AutoMapper;
using Clinic_Management.DTOs.Appointment;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class AppointmentProfile : Profile
    {
        public AppointmentProfile() 
        {
            CreateMap<CreateAppointmentDto, Appointment>()
                .ForMember(appointment => appointment.Status, options => options.Ignore());
            CreateMap<UpdateAppointmentDto, Appointment>()
                .ForMember(appointment => appointment.Status, options => options.Ignore());
            CreateMap<Appointment, ReadAppointmentDto>()
                .ForMember(dto => dto.VisitId,
                    options => options.MapFrom(appointment => appointment.Visit == null ? (int?)null : appointment.Visit.VisitId));
        }
    }
}
