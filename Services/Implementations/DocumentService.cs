using AutoMapper;
using Clinic_Management.DTOs.Documents;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;


namespace Clinic_Management.Services.Implementations
{
    public class DocumentService : IDocumentService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;

        public DocumentService(IUnitOfWork uow, IMapper mapper)
        {
            _uow = uow;
            _mapper = mapper;
        }

        public async Task<IEnumerable<ReadDocumentDto>> GetAllAsync(CancellationToken ct = default)
        {
            var documents = await _uow.Documents.GetAllAsync(ct);
            return _mapper.Map<IEnumerable<ReadDocumentDto>>(documents);
        }

        public async Task<ReadDocumentDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var document = await _uow.Documents.GetByIdAsync(id, ct);
            
            if(document == null)
            {
                throw new KeyNotFoundException($"Document with id {id} not found");
            }

            return _mapper.Map<ReadDocumentDto>(document);
        }

        public async Task<ReadDocumentDto> CreateAsync(CreateDocumentDto dto,  CancellationToken ct = default)
        {
            var visitExists = await _uow.Visits.GetByIdAsync(dto.VisitId, ct);
            if (visitExists == null)
            {
                throw new ArgumentException($"Visit with id {dto.VisitId} not found");
            }

            var document = _mapper.Map<Document>(dto);

            await _uow.Documents.CreateAsync(document, ct);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadDocumentDto>(document);
        }

        public async Task<ReadDocumentDto> UpdateAsync(int id, UpdateDocumentDto dto, CancellationToken ct = default)
        {
            var document = await _uow.Documents.GetByIdAsync(id, ct);

            if(document == null)
            {
                throw new KeyNotFoundException($"Document with id {id} not found");
            }

            var visitExists = await _uow.Visits.GetByIdAsync(dto.VisitId, ct);
            if (visitExists == null)
            {
                throw new ArgumentException($"Visit with id {id} not found");
            }

            _mapper.Map(dto, document);

            _uow.Documents.Update(document);

            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadDocumentDto>(document);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var document = await _uow.Documents.GetByIdAsync(id, ct);

            if( document == null )
            {
                throw new KeyNotFoundException($"Document with id {id} not found");
            }

            _uow.Documents.Delete(document);
            await _uow.SaveChangesAsync(ct);
        }



    }
}
