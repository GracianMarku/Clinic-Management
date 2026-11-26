using Clinic_Management.DTOs.AI;

namespace Clinic_Management.Services.Interfaces

{ 
        public interface IPatientHistoryService
        {
            Task<PatientHistorySummaryResponseDto> GenerateSummaryAsync(int patientId, PatientHistorySummaryRequestDto request, 
                CancellationToken ct = default);
        }   
}
