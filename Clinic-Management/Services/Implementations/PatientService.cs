using AutoMapper;
using Clinic_Management.DTOs.Patients;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Clinic_Management.Services.Implementations
{
    public class PatientService : IPatientService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;

        public PatientService(IUnitOfWork uow, IMapper mapper)
        {
            _uow = uow;
            _mapper = mapper;
        }

        public async Task<IEnumerable<ReadPatientDto>> GetAllAsync(CancellationToken ct = default)
        {
            var patients = await _uow.Patients.GetAllAsync(ct);
            return _mapper.Map<IEnumerable<ReadPatientDto>>(patients);
        }

        public async Task<ReadPatientDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var patients = await _uow.Patients.GetByIdAsync(id, ct);
            if(patients == null)
            {
                throw new KeyNotFoundException($"Patient with id {id} not found");
            }

            return _mapper.Map<ReadPatientDto>(patients);
        }

        public async Task<ReadPatientDto> CreateAsync(CreatePatientDto dto, CancellationToken ct = default)
        {
            //var patient = _mapper.Map<Patient>(dto);
            
            if(dto.DateOfBirth.Date > DateTime.UtcNow.Date)
            {
                throw new ArgumentException("Date of birth cannot be in the future");
            }

            var patient = _mapper.Map<Patient>(dto);

            patient.CreatedAt = DateTime.UtcNow;

            await _uow.Patients.CreateAsync(patient, ct);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadPatientDto>(patient);
        }

        public async Task<ReadPatientDto> UpdateAsync(int id, UpdatePatientDto dto, CancellationToken ct = default)
        {
            var patient = await _uow.Patients.GetByIdAsync(id, ct);

            if(patient is null)
            {
                throw new KeyNotFoundException($"Patient with id {id} not found");
            }

            if (dto.DateOfBirth.Date > DateTime.UtcNow.Date)
            {
                throw new ArgumentException("Date of birth cannot be in the future");
            }

            _mapper.Map(dto, patient);

            _uow.Patients.Update(patient);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadPatientDto>(patient);

        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var patient = await _uow.Patients.GetByIdAsync(id, ct);

            if(patient == null)
            {
                throw new KeyNotFoundException($"Patient with id {id} not found");
            }

            var hasVisits = await _uow.Visits.HasVisitsAsync(id, ct);

            if(hasVisits)
            {
                throw new InvalidOperationException("Patient cannot be deleted because they have visits"); 
            }

            _uow.Patients.Delete(patient);
            await _uow.SaveChangesAsync(ct);
        }


    }
}
