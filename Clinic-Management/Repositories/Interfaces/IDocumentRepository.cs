using Clinic_Management.Entities;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IDocumentRepository
    {
        Task<List<Document>> GetAllAsync(CancellationToken ct = default);
        Task<Document?> GetByIdAsync(int id, CancellationToken ct = default);
        Task CreateAsync(Document document, CancellationToken ct = default);
        void Update(Document document);
        void Delete(Document document);

        Task<bool> HasDocumentsAsync(int visitId, CancellationToken ct = default);
        
    }
}
