using Clinic_Management.Storage.Interfaces;

namespace Clinic_Management.Storage.Implementations
{
    public class LocalFileStorageService : IFileStorageService
    {
        private readonly string _storagePath;

        public LocalFileStorageService(IConfiguration configuration)
        {
            _storagePath = Path.GetFullPath(
                configuration["FileStorage:Path"]
                ?? throw new InvalidOperationException(
                    "File storage path is not configured."));

            Directory.CreateDirectory(_storagePath);
        }

        public async Task<string> SaveAsync(
            Stream fileStream,
            string extension,
            CancellationToken ct = default)
        {
            extension = extension.ToLowerInvariant();

            if (extension is not (".pdf" or ".jpg" or ".jpeg" or ".png"))
            {
                throw new ArgumentException(
                    "Unsupported file extension.");
            }

            var storedFileName = $"{Guid.NewGuid():N}{extension}";
            var filePath = GetFilePath(storedFileName);

            try
            {
                await using var stream = new FileStream(
                    filePath,
                    FileMode.CreateNew,
                    FileAccess.Write,
                    FileShare.None);

                await fileStream.CopyToAsync(stream, ct);

                return storedFileName;
            }
            catch
            {
                File.Delete(filePath);
                throw;
            }
        }

        public Task<Stream> GetAsync(
            string storedFileName,
            CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            var filePath = GetFilePath(storedFileName);

            if (!File.Exists(filePath))
            {
                throw new KeyNotFoundException(
                    "The stored file was not found.");
            }

            Stream stream = File.OpenRead(filePath);

            return Task.FromResult(stream);
        }

        public Task DeleteAsync(
            string storedFileName,
            CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            var filePath = GetFilePath(storedFileName);

            File.Delete(filePath);

            return Task.CompletedTask;
        }

        private string GetFilePath(string storedFileName)
        {
            if (string.IsNullOrWhiteSpace(storedFileName) ||
                storedFileName != Path.GetFileName(storedFileName) ||
                storedFileName.Contains('/') ||
                storedFileName.Contains('\\') ||
                storedFileName is "." or "..")
            {
                throw new ArgumentException(
                    "Invalid stored file name.");
            }

            return Path.Combine(_storagePath, storedFileName);
        }
    }
}
