using AutoMapper;
using Clinic_Management.DTOs.PrescriptionItem;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;

using Clinic_Management.Auth;
using Clinic_Management.Enums;

namespace Clinic_Management.Services.Implementations
{
    public class PrescriptionItemService : IPrescriptionItemService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;
        private readonly ClinicalAccess _access;

        public PrescriptionItemService(IUnitOfWork uow, IMapper mapper, ClinicalAccess access)
        {
            _uow = uow;
            _mapper = mapper;
            _access = access;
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
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var prescription = await GetOwnedPrescriptionAsync(dto.PrescriptionId, ct);

            //Normalized
            var normalizedMedication = dto.MedicationName.Trim().ToLower();
            
            //Dublicate check
            var exists = await _uow.PrescriptionItems.ExistsMedicationAsync(dto.PrescriptionId, normalizedMedication, ct);

            if (exists)
            {
                throw new RequestConflictException($"This medication already exists in prescription");
            }

            var prescriptionItem = _mapper.Map<PrescriptionItem>(dto);

            //Save the normalized value
            prescriptionItem.MedicationName = normalizedMedication;

            prescription.RevokeRelease();
            await _uow.PrescriptionItems.CreateAsync(prescriptionItem, ct);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return _mapper.Map<ReadPrescriptionItemDto>(prescriptionItem);
        }

        public async Task<ReadPrescriptionItemDto> UpdateAsync(int id, UpdatePrescriptionItemDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var prescriptionItem = await _uow.PrescriptionItems.GetByIdAsync(id, ct);

            if( prescriptionItem == null)
            {
                throw new KeyNotFoundException($"Prescription item id {id} not found");
            }

            var originalPrescription = await GetOwnedPrescriptionAsync(prescriptionItem.PrescriptionId, ct);
            if (!_access.IsAdmin && prescriptionItem.PrescriptionId != dto.PrescriptionId)
                throw new ForbiddenOperationException();
            var prescription = prescriptionItem.PrescriptionId == dto.PrescriptionId
                ? originalPrescription : await GetOwnedPrescriptionAsync(dto.PrescriptionId, ct);

            //Normalized
            var normalizedMedication = dto.MedicationName.Trim().ToLower();

            var exists = await _uow.PrescriptionItems.ExistsMedicationUpdateAsync(dto.PrescriptionId, id, normalizedMedication, ct);

            if (exists)
            {
                throw new RequestConflictException($"This prescription has already this medication");
            }

            _mapper.Map(dto, prescriptionItem);
            
            //Save
            prescriptionItem.MedicationName = normalizedMedication;

            originalPrescription.RevokeRelease();
            prescription.RevokeRelease();
            _uow.PrescriptionItems.Update(prescriptionItem);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return _mapper.Map<ReadPrescriptionItemDto>(prescriptionItem);
        }

        private async Task<Prescription> GetOwnedPrescriptionAsync(int id, CancellationToken ct)
        {
            var prescription = await _uow.Prescriptions.GetByIdAsync(id, ct)
                ?? throw new KeyNotFoundException("Prescription not found.");
            _access.RequireVisitOwner(prescription.Visit);
            return prescription;
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var prescriptionItem = await _uow.PrescriptionItems.GetByIdAsync(id, ct);

            if(prescriptionItem == null)
            {
                throw new KeyNotFoundException($"Prescription item with id {id} not found");
            }

            var prescription = await GetOwnedPrescriptionAsync(prescriptionItem.PrescriptionId, ct);
            prescription.RevokeRelease();
            _uow.PrescriptionItems.Delete(prescriptionItem);
             await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
    }
}
