namespace Clinic_Management.Storage.Interfaces
{
    public interface IFileStorageService
    {
        Task<string> SaveAsync(Stream fileStream, string extension, CancellationToken ct = default);

        Task<Stream> GetAsync(string storedFileName, CancellationToken ct = default);

        Task DeleteAsync(string storedFileName, CancellationToken ct = default);
    }
}
