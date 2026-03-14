using AutoMapper;
using Clinic_Management.DTOs.Documents;
using Clinic_Management.Entities;

namespace Clinic_Management.Mapping
{
    public class DocumentProfile : Profile
    {
        public DocumentProfile()
        {
            CreateMap<CreateDocumentDto, Document>();
            CreateMap<UpdateDocumentDto, Document>();
            CreateMap<Document, ReadDocumentDto>();
        }
    }
}
