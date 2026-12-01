using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;


using Clinic_Management.Auth;

namespace Clinic_Management.Repositories.Implementations
{
    public class DocumentRepository : IDocumentRepository
    {
        private readonly ClinicDbContext _db;
        private readonly ClinicalAccess _access;
    
        public DocumentRepository(ClinicDbContext db, ClinicalAccess access)
        {
            _db = db;
            _access = access;
        }

        public async Task<List<Document>> GetAllAsync(CancellationToken ct = default)
        {
            return await _access.Documents()
                .AsNoTracking()
                .Include(d => d.Patient)
                .OrderByDescending(d => d.UploadedAt)
                .ToListAsync(ct);
        }

        public async Task<Document?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _access.Documents()
                .Include(d => d.Patient)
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
