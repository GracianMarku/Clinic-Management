using AutoMapper;
using Clinic_Management.DTOs.Prescription;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;

using Clinic_Management.Auth;
using Clinic_Management.Enums;

namespace Clinic_Management.Services.Implementations
{
    public class PrescriptionService : IPrescriptionService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;
        private readonly ClinicalAccess _access;

        public PrescriptionService(IUnitOfWork uow, IMapper mapper, ClinicalAccess access)
        {
            _uow = uow;
            _mapper = mapper;
            _access = access;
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
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var visit = await _uow.Visits.GetByIdAsync(dto.VisitId, ct);

            if(visit == null)
            {
                throw new RequestValidationException($"Visit with id {dto.VisitId} not found");
            }

            _access.RequireVisitOwner(visit);

            if(dto.Date.Date > DateTime.UtcNow.Date)
            {
                throw new RequestConflictException("Prescription cannot be in the future");
            }

            var prescription = _mapper.Map<Prescription>(dto);
            var medicationNames = new HashSet<string>(StringComparer.Ordinal);
            foreach (var item in prescription.PrescriptionItem)
            {
                if (!medicationNames.Add(item.MedicationName))
                    throw new RequestConflictException("This medication already exists in prescription.");
            }

            await _uow.Prescriptions.CreateAsync(prescription, ct);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return _mapper.Map<ReadPrescriptionDto>(prescription);
        }

        public async Task<ReadPrescriptionDto> UpdateAsync(int id, UpdatePrescriptionDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var prescription = await _uow.Prescriptions.GetByIdAsync(id, ct);

            if( prescription == null)
            {
                throw new KeyNotFoundException($"Prescription with id {id} not found");
            }

            _access.RequireVisitOwner(prescription.Visit);
            if (!_access.IsAdmin && prescription.VisitId != dto.VisitId)
                throw new ForbiddenOperationException();

            var visit = await _uow.Visits.GetByIdAsync(dto.VisitId, ct);

            if (visit == null)
            {
                throw new RequestValidationException($"Visit with id {dto.VisitId} not found");
            }

            _access.RequireVisitOwner(visit);
            if (prescription.Visit.PatientId != visit.PatientId)
                throw new RequestConflictException("A prescription cannot be moved to a different patient.");

            if (dto.Date.Date > DateTime.UtcNow.Date)
            {
                throw new RequestConflictException("Prescription date cannot be in the future");
            }

            _mapper.Map(dto, prescription);
            prescription.RevokeRelease();

            _uow.Prescriptions.Update(prescription);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return _mapper.Map<ReadPrescriptionDto>(prescription);
        }

        public async Task<PrescriptionReleaseDto> ReleaseAsync(int id, CancellationToken ct)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var prescription = await _uow.Prescriptions.GetByIdAsync(id, ct)
                ?? throw new KeyNotFoundException("Prescription not found.");
            _access.RequireVisitOwner(prescription.Visit);
            if (prescription.Visit.Status != VisitStatus.Completed)
                throw new RequestConflictException("The visit must be completed before releasing a prescription.");
            if (!await _uow.PrescriptionItems.HasItemsAsync(id, ct))
                throw new RequestConflictException("Add at least one medication before releasing a prescription.");

            prescription.ReleasedAt ??= DateTime.UtcNow;
            prescription.ReleasedByUserId ??= _access.UserId;
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return new PrescriptionReleaseDto(id, prescription.ReleasedAt.Value, prescription.ReleasedByUserId);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var prescription = await _uow.Prescriptions.GetByIdAsync(id, ct);

            if(prescription == null)
            {
                throw new KeyNotFoundException($"Prescription with id {id} not found");
            }

            _access.RequireVisitOwner(prescription.Visit);
            var items = await _uow.PrescriptionItems.HasItemsAsync(id, ct);

            if (items)
            {
                throw new RequestValidationException("You cannot delete this prescription because it has prescription items");
            }
           
            _uow.Prescriptions.Delete(prescription);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
    }
}
