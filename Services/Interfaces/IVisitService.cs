using Clinic_Management.DTOs.Visit;

namespace Clinic_Management.Services.Interfaces
{
    public interface IVisitService
    {
        Task<IEnumerable<ReadVisitDto>> GetAllAsync(CancellationToken ct = default);
        Task<ReadVisitDto> GetByIdAsync(int id,  CancellationToken ct = default);
        Task<ReadVisitDto> CreateAsync(CreateVisitDto dto,  CancellationToken ct = default);
        Task<ReadVisitDto> UpdateAsync(int id, UpdateVisitDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);

    }
}
