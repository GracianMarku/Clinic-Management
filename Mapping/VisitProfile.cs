using AutoMapper;
using Clinic_Management.DTOs.Visit;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class VisitProfile : Profile
    {
        public VisitProfile()
        {
            CreateMap<CreateVisitDto, Visit>().ReverseMap();
            CreateMap<UpdateVisitDto, Visit>();
            CreateMap<Visit, ReadVisitDto>();
        }
    }
}

