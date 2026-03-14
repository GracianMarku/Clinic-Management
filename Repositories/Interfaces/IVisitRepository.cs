using Clinic_Management.Entities;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IVisitRepository
    {
        Task<List<Visit>> GetAllAsync(CancellationToken ct = default);
        Task<Visit?> GetByIdAsync(int id, CancellationToken ct = default);
        Task CreateAsync(Visit visit, CancellationToken ct = default);

        void Update(Visit visit);
        void Delete(Visit visit);
    }
}
