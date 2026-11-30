using Clinic_Management.DTOs.Documents;
using Microsoft.Identity.Client;

namespace Clinic_Management.Services.Interfaces
{
    public interface IDocumentService
    {
        Task<IEnumerable<ReadDocumentDto>> GetAllAsync(CancellationToken ct = default);
        Task<ReadDocumentDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<ReadDocumentDto> CreateAsync(CreateDocumentDto dto,  CancellationToken ct = default);
        Task<ReadDocumentDto> UpdateAsync(int id, UpdateDocumentDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
        Task<DocumentFileDto> GetFileAsync(int id, CancellationToken ct = default);
    }
}
