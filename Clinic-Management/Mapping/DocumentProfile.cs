using AutoMapper;
using Clinic_Management.DTOs.Documents;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class DocumentProfile : Profile
    {
        public DocumentProfile()
        {
            CreateMap<CreateDocumentDto, Document>()
               .ForMember(dest => dest.DocumentId, opt => opt.Ignore())
               .ForMember(dest => dest.Patient, opt => opt.Ignore())
               .ForMember(dest => dest.Visit, opt => opt.Ignore())
               .ForMember(dest => dest.UploadedAt, opt => opt.Ignore())
               .ForMember(dest => dest.FileName, opt => opt.Ignore())
               .ForMember(dest => dest.StoredFileName, opt => opt.Ignore())
               .ForMember(dest => dest.ContentType, opt => opt.Ignore())
               .ForMember(dest => dest.SizeBytes, opt => opt.Ignore());

            CreateMap<UpdateDocumentDto, Document>()
                .ForMember(dest => dest.DocumentId, opt => opt.Ignore())
                .ForMember(dest => dest.Patient, opt => opt.Ignore())
                .ForMember(dest => dest.Visit, opt => opt.Ignore())
                .ForMember(dest => dest.UploadedAt, opt => opt.Ignore())
                .ForMember(dest => dest.FileName, opt => opt.Ignore())
                .ForMember(dest => dest.StoredFileName, opt => opt.Ignore())
                .ForMember(dest => dest.ContentType, opt => opt.Ignore())
                .ForMember(dest => dest.SizeBytes, opt => opt.Ignore());

            CreateMap<Document, ReadDocumentDto>()
                .ForMember(
                    dest => dest.PatientFullName,
                    opt => opt.MapFrom(src =>
                        src.Patient.FirstName + " " + src.Patient.LastName));
        }
    }
}
