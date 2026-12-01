using AutoMapper;
using Clinic_Management.DTOs.Visit;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class VisitProfile : Profile
    {
        public VisitProfile()
        {
            CreateMap<CreateVisitDto, Visit>()
                .ForMember(visit => visit.PatientId, options => options.Ignore())
                .ForMember(visit => visit.DoctorId, options => options.Ignore());
            CreateMap<UpdateVisitDto, Visit>()
                .ForMember(visit => visit.AppointmentId, options => options.Ignore());
            CreateMap<Visit, ReadVisitDto>();
        }
    }
}

