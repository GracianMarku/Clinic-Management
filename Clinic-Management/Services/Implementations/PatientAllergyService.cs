using AutoMapper;
using Clinic_Management.DTOs.PatientAllergy;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Auth;

namespace Clinic_Management.Services.Implementations
{
    public class PatientAllergyService : IPatientAllergyService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;
        private readonly ClinicalAccess _access;

        public PatientAllergyService(IUnitOfWork uow, IMapper mapper, ClinicalAccess access)
        {
            _uow = uow;
            _mapper = mapper;
            _access = access;
        }

        public async Task <IEnumerable<ReadAllergyDto>> GetAllAsync(CancellationToken ct = default)
        {
            var allergies = await _uow.Allergies.GetAllAsync(ct);
            return _mapper.Map<IEnumerable<ReadAllergyDto>>(allergies);
        }

        public async Task<ReadAllergyDto> GetByIdAsync(int id,  CancellationToken ct = default)
        {
            var allergy = await _uow.Allergies.GetByIdAsync(id, ct);

            if (allergy == null)
            {
                throw new KeyNotFoundException($"Allergy with id {id} not found");
            }

            return _mapper.Map<ReadAllergyDto>(allergy);
        }

        public async Task<ReadAllergyDto> CreateAsync(CreateAllergyDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            await _access.RequirePatientAsync(dto.PatientId, ct);
            var allergen = dto.Allergen.Trim().ToLower();
            if (await _uow.Allergies.ExistsByPatientAndAllergenAsync(dto.PatientId, allergen, ct))
                throw new RequestConflictException("This patient already has an allergy for this allergen");

            var allergy = _mapper.Map<PatientAllergy>(dto);
            allergy.Allergen = allergen;
            await _uow.Allergies.CreateAsync(allergy, ct);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return _mapper.Map<ReadAllergyDto>(allergy);
        }

        public async Task<ReadAllergyDto> UpdateAsync(int id, UpdateAllergyDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var allergy = await _uow.Allergies.GetByIdAsync(id, ct)
                ?? throw new KeyNotFoundException("Patient allergy not found.");
            if (allergy.PatientId != dto.PatientId)
            {
                if (!_access.IsAdmin) throw new ForbiddenOperationException();
                await _access.RequirePatientAsync(dto.PatientId, ct);
            }

            var allergen = dto.Allergen.Trim().ToLower();
            if (await _uow.Allergies.ExistsByPatientAndAllergenUpdateAsync(dto.PatientId, id, allergen, ct))
                throw new RequestConflictException("This patient already has an allergy for this allergen");

            _mapper.Map(dto, allergy);
            allergy.Allergen = allergen;
            _uow.Allergies.Update(allergy);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return _mapper.Map<ReadAllergyDto>(allergy);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var allergy = await _uow.Allergies.GetByIdAsync(id, ct)
                ?? throw new KeyNotFoundException("Patient allergy not found.");
            _uow.Allergies.Delete(allergy);
            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }

        public async Task<IEnumerable<ReadAllergyDto>> GetByPatientIdAsync(int patientId, CancellationToken ct = default)
        {
            await _access.RequirePatientAsync(patientId, ct);

            var allergies = await _uow.Allergies.GetByPatientIdAsync(patientId, ct);

            return _mapper.Map<IEnumerable<ReadAllergyDto>>(allergies);
        }
    }
}
