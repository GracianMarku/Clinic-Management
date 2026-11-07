using AutoMapper;
using Clinic_Management.DTOs.Prescription;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;

namespace Clinic_Management.Services.Implementations
{
    public class PrescriptionService : IPrescriptionService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;

        public PrescriptionService(IUnitOfWork uow, IMapper mapper)
        {
            _uow = uow;
            _mapper = mapper;
        }

        public async Task <IEnumerable<ReadPrescriptionDto>> GetAllAsync(CancellationToken ct = default)
        {
            var prescription = await _uow.Prescriptions.GetAllAsync(ct);
            return _mapper.Map<IEnumerable<ReadPrescriptionDto>>(prescription);
        }

        public async Task<ReadPrescriptionDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var prescription = await _uow.Prescriptions.GetByIdAsync(id, ct);

            if(prescription == null)
            {
                throw new KeyNotFoundException($"Prescription with id {id} not found");
            }

            return _mapper.Map<ReadPrescriptionDto>(prescription);
        }

        public async Task<ReadPrescriptionDto> CreateAsync(CreatePrescriptionDto dto, CancellationToken ct = default)
        {
            var visit = await _uow.Visits.GetByIdAsync(dto.VisitId, ct);

            if(visit == null)
            {
                throw new ArgumentException($"Visit with id {dto.VisitId} not found");
            }

            if(dto.Date.Date > DateTime.UtcNow.Date)
            {
                throw new InvalidOperationException("Prescription cannot be in the future");
            }

            var prescription = _mapper.Map<Prescription>(dto);

            await _uow.Prescriptions.CreateAsync(prescription, ct);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadPrescriptionDto>(prescription);
        }

        public async Task<ReadPrescriptionDto> UpdateAsync(int id, UpdatePrescriptionDto dto, CancellationToken ct = default)
        {
            var prescription = await _uow.Prescriptions.GetByIdAsync(id, ct);

            if( prescription == null)
            {
                throw new KeyNotFoundException($"Prescription with id {id} not found");
            }

            var visit = await _uow.Visits.GetByIdAsync(dto.VisitId, ct);

            if (visit == null)
            {
                throw new ArgumentException($"Visit with id {dto.VisitId} not found");
            }

            if (dto.Date.Date > DateTime.UtcNow.Date)
            {
                throw new InvalidOperationException("Prescription date cannot be in the future");
            }

            _mapper.Map(dto, prescription);

            _uow.Prescriptions.Update(prescription);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadPrescriptionDto>(prescription);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var prescription = await _uow.Prescriptions.GetByIdAsync(id, ct);

            if(prescription == null)
            {
                throw new KeyNotFoundException($"Prescription with id {id} not found");
            }

            var items = await _uow.PrescriptionItems.HasItemsAsync(id, ct);

            if (items)
            {
                throw new ArgumentException("You cannot delete this prescription because it has prescription items");
            }
           
            _uow.Prescriptions.Delete(prescription);
            await _uow.SaveChangesAsync(ct);
        }
    }
}
