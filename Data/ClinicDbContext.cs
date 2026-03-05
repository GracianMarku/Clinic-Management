using Microsoft.EntityFrameworkCore;

namespace Clinic_Management.Data
{
    public class ClinicDbContext : DbContext
    {
        public  ClinicDbContext(DbContextOptions<ClinicDbContext> options) : base (options) 
            {}
    }
}
