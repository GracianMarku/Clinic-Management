using AutoMapper;
using Clinic_Management.DTOs.Patients;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Http.HttpResults;

using Clinic_Management.Auth;

namespace Clinic_Management.Services.Implementations
{
    public class PatientService : IPatientService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;
        private readonly ClinicalAccess _access;

        public PatientService(IUnitOfWork uow, IMapper mapper, ClinicalAccess access)
        {
            _uow = uow;
            _mapper = mapper;
            _access = access;
        }

        public async Task<IEnumerable<ReadPatientDto>> GetAllAsync(CancellationToken ct = default)
        {
            var patients = await _uow.Patients.GetAllAsync(ct);
            return patients.Select(ReadPatient).ToList();
        }

        public async Task<ReadPatientDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var patients = await _uow.Patients.GetByIdAsync(id, ct);
            if(patients == null)
            {
                throw new KeyNotFoundException($"Patient with id {id} not found");
            }

            return ReadPatient(patients);
        }

        public async Task<ReadPatientDto> CreateAsync(CreatePatientDto dto, CancellationToken ct = default)
        {
            //var patient = _mapper.Map<Patient>(dto);
            
            if (dto.DateOfBirth?.Date > DateTime.UtcNow.Date)
            {
                throw new RequestValidationException("Date of birth cannot be in the future");
            }

            var patient = _mapper.Map<Patient>(dto);

            if (_access.IsReceptionist) patient.Notes = string.Empty;
            patient.CreatedAt = DateTime.UtcNow;

            await _uow.Patients.CreateAsync(patient, ct);
            await _uow.SaveChangesAsync(ct);

            return ReadPatient(patient);
        }

        public async Task<ReadPatientDto> UpdateAsync(int id, UpdatePatientDto dto, CancellationToken ct = default)
        {
            var patient = await _uow.Patients.GetByIdAsync(id, ct);

            if(patient is null)
            {
                throw new KeyNotFoundException($"Patient with id {id} not found");
            }

            if (dto.DateOfBirth?.Date > DateTime.UtcNow.Date)
            {
                throw new RequestValidationException("Date of birth cannot be in the future");
            }

            var originalNotes = patient.Notes;
            _mapper.Map(dto, patient);
            if (_access.IsReceptionist) patient.Notes = originalNotes;
            await _uow.SaveChangesAsync(ct);

            return ReadPatient(patient);

        }

        public Task<List<PortalVisitDto>> GetPortalVisitsAsync(CancellationToken ct) =>
            _uow.Visits.GetPortalVisitsAsync(null, ct);

        public async Task<PortalVisitDto> GetPortalVisitAsync(int id, CancellationToken ct) =>
            (await _uow.Visits.GetPortalVisitsAsync(id, ct)).SingleOrDefault()
            ?? throw new KeyNotFoundException("Visit not found.");

        public Task<List<PortalPrescriptionDto>> GetPortalPrescriptionsAsync(CancellationToken ct) =>
            _uow.Prescriptions.GetPortalPrescriptionsAsync(null, ct);

        public async Task<PortalPrescriptionDto> GetPortalPrescriptionAsync(int id, CancellationToken ct) =>
            (await _uow.Prescriptions.GetPortalPrescriptionsAsync(id, ct)).SingleOrDefault()
            ?? throw new KeyNotFoundException("Prescription not found.");

        private ReadPatientDto ReadPatient(Patient patient)
        {
            var result = _mapper.Map<ReadPatientDto>(patient);
            if (_access.IsReceptionist) result.Notes = null;
            return result;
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
                throw new RequestConflictException("Patient cannot be deleted because they have visits"); 
            }

            _uow.Patients.Delete(patient);
            await _uow.SaveChangesAsync(ct);
        }


    }
}
