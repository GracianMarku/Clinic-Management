using AutoMapper;
using Clinic_Management.DTOs.Appointment;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Identity;
using System.Xml;

namespace Clinic_Management.Services.Implementations
{
    public class AppointmentService : IAppointmentService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;
        private readonly UserManager<AppUser> _userManager;

        public AppointmentService(IUnitOfWork uow, IMapper mapper, UserManager<AppUser> userManager)
        {
            _uow = uow;
            _mapper = mapper;
            _userManager = userManager;
        }

        public async Task<IEnumerable<  ReadAppointmentDto>> GetAllAsync(CancellationToken ct = default)
        {
            var appointments = await _uow.Appointments.GetAllAsync(ct);
            return _mapper.Map<IEnumerable<ReadAppointmentDto>>(appointments);
        }

        public async Task<ReadAppointmentDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
           
            var appointment = await _uow.Appointments.GetByIdAsync(id, ct);

            if(appointment == null)
            {
                throw new KeyNotFoundException($"Appointment with id {id} not found");
            }

            return _mapper.Map<ReadAppointmentDto>(appointment);
        }

        public async Task<ReadAppointmentDto> CreateAsync(CreateAppointmentDto dto, CancellationToken ct = default)
        {

            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);
            if(patient == null )
            {
                throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");
            }

            await ValidateDoctorAsync(dto.DoctorId);


            if (dto.StartTime >= dto.EndTime)
            {
                throw new ArgumentException("Start time must be before end time");
            }

            if(dto.StartTime < DateTime.UtcNow)
            {
                throw new ArgumentException("Appointment cannot be in the past ");
            }

            var hasOverlap = await _uow.Appointments.HasDoctorOverlapAsync(
                dto.DoctorId,
                dto.StartTime,
                dto.EndTime,
                ct
                );

            if(hasOverlap)
            {
                throw new InvalidOperationException("Doctor already has an appointment in this range");
            }

            var hasOverlapPatient = await _uow.Appointments.HasPatientOverlapAsync(
                dto.PatientId,
                dto.StartTime,
                dto.EndTime,
                ct
                );
            
            if(hasOverlapPatient)
            {
                throw new InvalidOperationException("Patient already has an appointent in this range");
            }
            
            var appointment = _mapper.Map<Appointment>(dto);

            await _uow.Appointments.CreateAsync(appointment, ct);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadAppointmentDto>(appointment);
        }

        public async Task<ReadAppointmentDto> UpdateAsync(int id, UpdateAppointmentDto dto, CancellationToken ct = default)
        {
            var appointment = await _uow.Appointments.GetByIdAsync(id, ct);

            if (appointment == null)
            {
                throw new KeyNotFoundException($"Appointment with id {id} not found");
            }

            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);
            if(patient == null)
            {
                throw new KeyNotFoundException($"Patient with id {dto.PatientId} not found");
            }

            await ValidateDoctorAsync(dto.DoctorId);

            if (dto.StartTime >= dto.EndTime)
            {
                throw new ArgumentException("Start time must be before end time");
            }

            if (dto.StartTime < DateTime.UtcNow)
            {
                throw new ArgumentException("Appointment cannot be in the past ");
            }

            var hasOverlapDoctor = await _uow.Appointments.HasDoctorOverlapForUpdateAsync(
                dto.DoctorId,
                dto.StartTime,
                dto.EndTime,
                excludeAppointmentId: id,
                ct
                );

            if (hasOverlapDoctor)
            {
                throw new InvalidOperationException("Doctor already has an appointment in this time range");
            }

            var hasOverlapPatient = await _uow.Appointments.HasPatientOverlapForUpdateAsync(
                dto.PatientId, 
                dto.StartTime, 
                dto.EndTime, 
                excludeAppointmentId: id, ct
                );

            if(hasOverlapPatient)
            {
                throw new InvalidOperationException("Patient already has an appointment in this time range");
            }

            _mapper.Map(dto, appointment);

            _uow.Appointments.Update(appointment);
            await _uow.SaveChangesAsync(ct);

            return _mapper.Map<ReadAppointmentDto>(appointment);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var appointment = await _uow.Appointments.GetByIdAsync(id, ct);

            if(appointment is null)
            {
                throw new KeyNotFoundException($"Appointment with id {id} not found");
            }

            _uow.Appointments.Delete(appointment);
            await _uow.SaveChangesAsync(ct);
        }

        private async Task ValidateDoctorAsync(string doctorId)
        {
            if (string.IsNullOrWhiteSpace(doctorId))
            {
                throw new ArgumentException("Doctor id is required");
            }

            var doctor = await _userManager.FindByIdAsync(doctorId);

            if (doctor == null)
            {
                throw new KeyNotFoundException("Doctor not found");
            }

            if (!await _userManager.IsInRoleAsync(
                doctor, UserRole.Doctor.ToString()))
            {
                throw new ArgumentException(
                    "The selected user is not a doctor");
            }
        }
    }
}
