using AutoMapper;
using Clinic_Management.DTOs.Documents;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Storage.Interfaces;


using Clinic_Management.Auth;

namespace Clinic_Management.Services.Implementations
{
    public class DocumentService : IDocumentService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMapper _mapper;
        private readonly ClinicalAccess _access;
        private readonly IFileStorageService _fileStorage;
        private readonly ILogger<DocumentService> _logger;

        public DocumentService(IUnitOfWork uow, IMapper mapper, IFileStorageService fileStorage, ILogger<DocumentService> logger, ClinicalAccess access)
        {
            _uow = uow;
            _mapper = mapper;
            _access = access;
            _fileStorage = fileStorage;
            _logger = logger;
        }   

        public async Task<IEnumerable<ReadDocumentDto>> GetAllAsync(CancellationToken ct = default)
        {
            var documents = await _uow.Documents.GetAllAsync(ct);
            return _mapper.Map<IEnumerable<ReadDocumentDto>>(documents);
        }

        public async Task<ReadDocumentDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var document = await _uow.Documents.GetByIdAsync(id, ct);
            
            if(document == null)
            {
                throw new KeyNotFoundException($"Document with id {id} not found");
            }

            return _mapper.Map<ReadDocumentDto>(document);
        }

        public async Task<ReadDocumentDto> CreateAsync(CreateDocumentDto dto,  CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            if (_access.IsReceptionist && dto.VisitId.HasValue)
                throw new ForbiddenOperationException();
            var patient = await _uow.Patients.GetByIdAsync(
       dto.PatientId, ct);

            if (patient == null)
            {
                throw new KeyNotFoundException(
                    $"Patient with id {dto.PatientId} not found");
            }

            if (dto.VisitId.HasValue)
            {
                var visit = await _uow.Visits.GetByIdAsync(
                    dto.VisitId.Value, ct);

                if (visit == null)
                {
                    throw new KeyNotFoundException(
                        $"Visit with id {dto.VisitId} not found");
                }

                if (visit.PatientId != dto.PatientId)
                {
                    throw new RequestValidationException(
                        "The selected visit does not belong to this patient.");
                }
            }

            if (!Enum.IsDefined(dto.Type))
            {
                throw new RequestValidationException("Invalid document type.");
            }

            var contentType = await ValidateFileAsync(dto.File, ct);

            var fileName = Path.GetFileName(
                dto.File.FileName.Replace('\\', '/'));

            var extension = Path.GetExtension(fileName);

            var document = _mapper.Map<Document>(dto);

            document.Patient = patient;
            document.FileName = fileName;
            document.ContentType = contentType;
            document.SizeBytes = (int)dto.File.Length;
            document.UploadedAt = DateTime.UtcNow;

            await using var stream = dto.File.OpenReadStream();

            document.StoredFileName = await _fileStorage.SaveAsync(
                stream, extension, ct);

            try
            {
                await _uow.Documents.CreateAsync(document, ct);
                await _uow.SaveChangesAsync(ct);
                await transaction.CommitAsync(ct);
            }
            catch
            {
                await _fileStorage.DeleteAsync(
                    document.StoredFileName,
                    CancellationToken.None);

                throw;
            }

            return _mapper.Map<ReadDocumentDto>(document);
        }

        public async Task<ReadDocumentDto> UpdateAsync(int id, UpdateDocumentDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var document = await _uow.Documents.GetByIdAsync(id, ct);

            if(document == null)
            {
                throw new KeyNotFoundException($"Document with id {id} not found");
            }

            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct);

            if (patient == null)
            {
                throw new KeyNotFoundException(
                    $"Patient with id {dto.PatientId} not found");
            }

            if (dto.VisitId.HasValue)
            {
                var visit = await _uow.Visits.GetByIdAsync(dto.VisitId.Value, ct);

                if (visit == null)
                {
                    throw new KeyNotFoundException(
                        $"Visit with id {dto.VisitId} not found");
                }

                if (visit.PatientId != dto.PatientId)
                {
                    throw new RequestValidationException(
                        "The selected visit does not belong to this patient");
                }
            }

            if (!Enum.IsDefined(dto.Type))
            {
                throw new RequestValidationException("Invalid document type.");
            }

            _mapper.Map(dto, document);

            document.Patient = patient;

            _uow.Documents.Update(document);

            await _uow.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return _mapper.Map<ReadDocumentDto>(document);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var document = await _uow.Documents.GetByIdAsync(id, ct);

            if (document == null)
            {
                throw new KeyNotFoundException(
                    $"Document with id {id} not found.");
            }

            var storedFileName = document.StoredFileName;

            _uow.Documents.Delete(document);

            await _uow.SaveChangesAsync(ct);

            try
            {
                await _fileStorage.DeleteAsync(
                    storedFileName,
                    CancellationToken.None);
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Failed to delete physical file for document {DocumentId}",
                    id);
            }
        }

        public async Task<DocumentFileDto> GetFileAsync(int id, CancellationToken ct = default)
        {
            var document = await _uow.Documents.GetByIdAsync(id, ct);

            if (document == null)
            {
                throw new KeyNotFoundException(
                    $"Document with id {id} not found.");
            }

            var stream = await _fileStorage.GetAsync(
                document.StoredFileName, ct);

            return new DocumentFileDto
            {
                FileStream = stream,
                FileName = document.FileName,
                ContentType = document.ContentType
            };
        }

        private const long MaxFileSize = 10 * 1024 * 1024;

        private static readonly Dictionary<string, string> AllowedFileTypes = new()
        {
            { ".pdf", "application/pdf" },
            { ".jpg", "image/jpeg" },
            { ".jpeg", "image/jpeg" },
            { ".png", "image/png" }
        };

        private static async Task<string> ValidateFileAsync(
    IFormFile file,
    CancellationToken ct)
        {
            if (file == null || file.Length == 0)
            {
                throw new RequestValidationException("A file is required.");
            }

            if (file.Length > MaxFileSize)
            {
                throw new RequestValidationException(
                    "File size cannot exceed 10 MB.");
            }

            var extension = Path.GetExtension(file.FileName)
                .ToLowerInvariant();

            if (!AllowedFileTypes.TryGetValue(extension, out var contentType))
            {
                throw new RequestValidationException("Unsupported file type.");
            }

            await using var stream = file.OpenReadStream();

            var header = new byte[8];

            var bytesRead = await stream.ReadAtLeastAsync(
                header, header.Length, false, ct);

            bool isValid = extension switch
            {
                ".pdf" => bytesRead >= 5 &&
                    header.AsSpan(0, 5).SequenceEqual("%PDF-"u8),

                ".jpg" or ".jpeg" => bytesRead >= 3 &&
                    header[0] == 0xFF &&
                    header[1] == 0xD8 &&
                    header[2] == 0xFF,

                ".png" => bytesRead >= 8 &&
                    header.AsSpan().SequenceEqual(
                        new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),

                _ => false
            };

            if (!isValid)
            {
                throw new RequestValidationException(
                    "File content does not match the selected file type.");
            }

            return contentType;
        }
    }
}
