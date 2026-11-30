using AutoMapper;
using Clinic_Management.DTOs.PrescriptionItem;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;

namespace Clinic_Management.Services.Implementations
{
    public class PrescriptionItemService : IPrescriptionItemService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;

        public PrescriptionItemService(IUnitOfWork uow, IMapper mapper)
        {
            _uow = uow;
            _mapper = mapper;
        }

        public async Task<IEnumerable<ReadPrescriptionItemDto>> GetAllAsync(CancellationToken ct = default)
        {
            var prescriptionItems = await _uow.PrescriptionItems.GetAllAsync(ct);
            return _mapper.Map<IEnumerable<ReadPrescriptionItemDto>>(prescriptionItems);
        }

        public async Task<ReadPrescriptionItemDto> GetByIdAsync(int id,  CancellationToken ct = default)
        {
            var prescriptionItem = await _uow.PrescriptionItems.GetByIdAsync(id, ct);

            if(prescriptionItem == null)
            {
                throw new KeyNotFoundException($"Prescription item id {id} not found");
            }

            return _mapper.Map<ReadPrescriptionItemDto>(prescriptionItem);
        }

        public async Task<ReadPrescriptionItemDto> CreateAsync(CreatePrescriptionItemDto dto, CancellationToken ct = default)
        {
            var prescription = await _uow.Prescriptions.GetByIdAsync(dto.PrescriptionId, ct);

            if (prescription == null)
            {
                throw new KeyNotFoundException($"Prescription with id {dto.PrescriptionId} not found");
            }

            //Normalized
            var normalizedMedication = dto.MedicationName.Trim().ToLower();
            
            //Dublicate check
            var exists = await _uow.PrescriptionItems.ExistsMedicationAsync(dto.PrescriptionId, normalizedMedication, ct);

            if (exists)
            {
                throw new InvalidOperationException($"This medication already exists in prescription");
            }

            var prescriptionItem = _mapper.Map<PrescriptionItem>(dto);

            //Save the normalized value
            prescriptionItem.MedicationName = normalizedMedication;

            await _uow.PrescriptionItems.CreateAsync(prescriptionItem, ct);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadPrescriptionItemDto>(prescriptionItem);
        }

        public async Task<ReadPrescriptionItemDto> UpdateAsync(int id, UpdatePrescriptionItemDto dto, CancellationToken ct = default)
        {
            var prescriptionItem = await _uow.PrescriptionItems.GetByIdAsync(id, ct);

            if( prescriptionItem == null)
            {
                throw new KeyNotFoundException($"Prescription item id {id} not found");
            }

            var prescription = await _uow.Prescriptions.GetByIdAsync(dto.PrescriptionId, ct);

            if (prescription == null)
            {
                throw new KeyNotFoundException($"Prescription with id {id} not found");
            }

            //Normalized
            var normalizedMedication = dto.MedicationName.Trim().ToLower();

            var exists = await _uow.PrescriptionItems.ExistsMedicationUpdateAsync(dto.PrescriptionId, id, normalizedMedication, ct);

            if (exists)
            {
                throw new InvalidOperationException($"This prescription has already this medication");
            }

            _mapper.Map(dto, prescriptionItem);
            
            //Save
            prescriptionItem.MedicationName = normalizedMedication;

            _uow.PrescriptionItems.Update(prescriptionItem);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadPrescriptionItemDto>(prescriptionItem);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var prescriptionItem = await _uow.PrescriptionItems.GetByIdAsync(id, ct);

            if(prescriptionItem == null)
            {
                throw new KeyNotFoundException($"Prescription item with id {id} not found");
            }

             _uow.PrescriptionItems.Delete(prescriptionItem);
             await _uow.SaveChangesAsync(ct);
        }
    }
}
