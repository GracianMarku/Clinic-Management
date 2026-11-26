using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;


namespace Clinic_Management.Repositories.Implementations
{
    public class DocumentRepository : IDocumentRepository
    {
        private readonly ClinicDbContext _db;
    
        public DocumentRepository(ClinicDbContext db)
        {
            _db = db;
        }

        public async Task<List<Document>> GetAllAsync(CancellationToken ct = default)
        {
            return await _db.Documents
                .AsNoTracking()
                .Include(d => d.Patient)
                .OrderByDescending(d => d.UploadedAt)
                .ToListAsync(ct);
        }

        public async Task<Document?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.Documents
                .Include(d => d.PatientId)
                .FirstOrDefaultAsync(d => d.DocumentId == id, ct);
        }

        public async Task CreateAsync(Document document, CancellationToken ct = default)
        {
            await _db.Documents.AddAsync(document, ct);
        }

        public void Update(Document document)
        {
            _db.Documents.Update(document);
        }

        public void Delete(Document document)
        {
            _db.Documents.Remove(document);
        }

        public async Task<bool> HasDocumentsAsync(int visitId, CancellationToken ct = default)
        {
            return await _db.Documents.AnyAsync(d => d.VisitId == visitId, ct);
        }

        
    }
}
