using AutoMapper;
using Clinic_Management.DTOs.Visit;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;

namespace Clinic_Management.Services.Implementations
{
    public class VisitService : IVisitService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;

        public VisitService(IUnitOfWork uow, IMapper mapper)
        {
            _uow = uow;
            _mapper = mapper;
        }

        public async Task<IEnumerable<ReadVisitDto>> GetAllAsync(CancellationToken ct = default)
        {
            var visits = await _uow.Visits.GetAllAsync(ct);
            return _mapper.Map<IEnumerable<ReadVisitDto>>(visits);
        }

        public async Task<ReadVisitDto> GetByIdAsync(int id,  CancellationToken ct = default)
        {
            var visit = await _uow.Visits.GetByIdAsync(id, ct);

            if(visit == null)
            {
                throw new KeyNotFoundException($"Visit with id {id} not found");
            }

            return _mapper.Map<ReadVisitDto>(visit);
        }

        public async Task<ReadVisitDto> CreateAsync(CreateVisitDto dto, CancellationToken ct = default)
        {
            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);

            if(patient == null)
            {
                throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");
            }

            if(dto.AppointmentId.HasValue)
            {
                var appoitment = await _uow.Appointments.GetByIdAsync(dto.AppointmentId.Value, ct);

                if(appoitment == null)
                {
                    throw new KeyNotFoundException($"Appointment with id {dto.AppointmentId} not found");
                }

                if(appoitment.PatientId != dto.PatientId)
                {
                    throw new InvalidOperationException("Appointment does not belong  to the select patient");
                }

                var hasVisit = await _uow.Visits.HasVisitForAppointmentAsync(dto.AppointmentId.Value, ct);

                if (hasVisit)
                {
                    throw new InvalidOperationException("Appointment already has a visit");
                }
            }


            var visit = _mapper.Map<Visit>(dto);

            await _uow.Visits.CreateAsync(visit, ct);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadVisitDto>(visit);
        }

        public async Task<ReadVisitDto> UpdateAsync(int id, UpdateVisitDto dto, CancellationToken ct = default)
        {
            var visit = await _uow.Visits.GetByIdAsync(id, ct);

            if(visit == null)
            {
                throw new KeyNotFoundException($"Visit with id {id} not found");
            }

            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);

            if (patient == null)
            {
                throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");
            }

            if (dto.AppointmentId.HasValue)
            {
                var appoitment = await _uow.Appointments.GetByIdAsync(dto.AppointmentId.Value, ct);

                if (appoitment == null)
                {
                    throw new KeyNotFoundException($"Appointment with id {dto.AppointmentId} not found");
                }

                if (appoitment.PatientId != dto.PatientId)
                {
                    throw new InvalidOperationException("Appointment does not belong  to the select patient");
                }

                var hasVisit = await _uow.Visits.HasVisitForAppointmentUpdateAsync(dto.AppointmentId.Value, id, ct);

                if(hasVisit)
                {
                    throw new InvalidOperationException("This appointment already has another visit");
                }
            }

                _mapper.Map(dto, visit);
            _uow.Visits.Update(visit);

            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadVisitDto>(visit);

        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var visit = await _uow.Visits.GetByIdAsync(id, ct);
            
            if(visit == null)
            {
                throw new KeyNotFoundException($"Visit with id {id} not found");
            }

            var hasDocument = await _uow.Documents.HasDocumentsAsync(id, ct);

            if (hasDocument)
            {
                throw new InvalidOperationException("You cannot delete this visit, because it has documents");
            }

            var hasPrescription = await _uow.Prescriptions.HasPrescriptionForVisitAsync(id, ct);

            if (hasPrescription)
            {
                throw new InvalidOperationException("You cannot delete this visit, because it has prescriptions");
            }

            _uow.Visits.Delete(visit);
            await _uow.SaveChangesAsync(ct);
        }
    }
}
