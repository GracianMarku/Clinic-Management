using AutoMapper;
using Clinic_Management.DTOs.AppointmentRequests;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping;

public class AppointmentRequestProfile : Profile
{
    public AppointmentRequestProfile()
    {
        CreateMap<AppointmentRequest, ReadAppointmentRequestDto>()
            .ForMember(dto => dto.RequestedDateTime, options => options.MapFrom(request =>
                DateTime.SpecifyKind(request.RequestedDateTime, DateTimeKind.Utc)))
            .ForMember(dto => dto.CreatedAt, options => options.MapFrom(request =>
                DateTime.SpecifyKind(request.CreatedAt, DateTimeKind.Utc)))
            .ForMember(dto => dto.ProcessedAt, options => options.MapFrom(request => request.ProcessedAt.HasValue
                ? (DateTime?)DateTime.SpecifyKind(request.ProcessedAt.Value, DateTimeKind.Utc)
                : null));
    }
}
