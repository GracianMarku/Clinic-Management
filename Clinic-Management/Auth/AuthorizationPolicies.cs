namespace Clinic_Management.Auth
{
    public static class AuthorizationPolicies
    {
        public const string AdminOnly = nameof(AdminOnly);
        public const string Staff = nameof(Staff);
        public const string ClinicalStaff = nameof(ClinicalStaff);
        public const string FrontDesk = nameof(FrontDesk);
        public const string PatientPortal = nameof(PatientPortal);
    }
}
