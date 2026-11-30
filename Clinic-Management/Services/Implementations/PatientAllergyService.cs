using AutoMapper;
using Clinic_Management.DTOs.PatientAllergy;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;
using System.ComponentModel.DataAnnotations.Schema;

namespace Clinic_Management.Services.Implementations
{
    public class PatientAllergyService : IPatientAllergyService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;

        public PatientAllergyService(IUnitOfWork uow, IMapper mapper)
        {
            _uow = uow;
            _mapper = mapper;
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
                var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);

                if(patient == null)
                {
                    throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");
                }

                // Normalized
                var normalizedAllergen = dto.Allergen.Trim().ToLower();

                // Dublicate check
                var exists = await _uow.Allergies.ExistsByPatientAndAllergenAsync(dto.PatientId, normalizedAllergen, ct);

                if(exists)
                {
                    throw new InvalidOperationException("This patient already has an allergy for this allergen");
                }

                var allergy = _mapper.Map<PatientAllergy>(dto);

                //Save the normalized value
                allergy.Allergen = normalizedAllergen;

                await _uow.Allergies.CreateAsync(allergy, ct);
                await _uow.SaveChangesAsync(ct);

                return _mapper.Map<ReadAllergyDto>(allergy); 
            }

        public async Task<ReadAllergyDto> UpdateAsync(int id, UpdateAllergyDto dto, CancellationToken ct = default)
        {
            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);

            if (patient == null)
            {
                throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");
            } 

            var allergy = await _uow.Allergies.GetByIdAsync(id, ct);

            if (allergy == null)
            {
                throw new KeyNotFoundException($"Patient Allergy with id {id} not found");
            }

            var normalizedAllergen = dto.Allergen.Trim().ToLower();

            var exists = await _uow.Allergies.ExistsByPatientAndAllergenUpdateAsync(dto.PatientId, id, normalizedAllergen, ct);
            if (exists)
            {
                throw new InvalidOperationException("This patient already has an allergy for this allergen");
            }

            _mapper.Map(dto, allergy);

            allergy.Allergen = normalizedAllergen;

            _uow.Allergies.Update(allergy);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadAllergyDto>(allergy);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var allergy = await _uow.Allergies.GetByIdAsync(id, ct);
            
            if(allergy == null)
            {
                throw new KeyNotFoundException($"Patient Allergy with id {id} not found");
            }

            _uow.Allergies.Delete(allergy);
            await _uow.SaveChangesAsync(ct);
        }

        public async Task<IEnumerable<ReadAllergyDto>> GetByPatientIdAsync(int patientId, CancellationToken ct = default)
        {
            var patient = await _uow.Patients.GetByIdAsync(patientId, ct);

            if (patient == null)
            {
                throw new KeyNotFoundException($"Patient with id {patientId} not found");
            }

            var allergies = await _uow.Allergies.GetByPatientIdAsync(patientId, ct);

            return _mapper.Map<IEnumerable<ReadAllergyDto>>(allergies);
        }
    }
}
