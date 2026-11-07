using Clinic_Management.DTOs.Appointment;
using Clinic_Management.DTOs.PrescriptionItem;

namespace Clinic_Management.Services.Interfaces
{
    public interface IPrescriptionItemService
    {
        Task<IEnumerable<ReadPrescriptionItemDto>> GetAllAsync(CancellationToken ct = default);
        Task<ReadPrescriptionItemDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<ReadPrescriptionItemDto> CreateAsync(CreatePrescriptionItemDto dto, CancellationToken ct = default);
        Task<ReadPrescriptionItemDto> UpdateAsync(int id, UpdatePrescriptionItemDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
