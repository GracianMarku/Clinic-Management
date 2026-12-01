using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;

namespace Clinic_Management.Auth;

internal static class CurrentAccount
{
    internal const string SecurityStampClaim = "clinic_account_version";

    internal static string AccountVersion(string stamp) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(stamp)));

    internal static async Task ValidateTokenAsync(TokenValidatedContext context)
    {
        var principal = context.Principal;
        var ids = principal?.FindAll(ClaimTypes.NameIdentifier).Select(claim => claim.Value).Distinct().ToArray();
        var roles = principal?.FindAll(ClaimTypes.Role).Select(claim => claim.Value).ToArray();
        var stamps = principal?.FindAll(SecurityStampClaim).Select(claim => claim.Value).ToArray();
        if (ids is not { Length: 1 } || roles is not { Length: 1 } || stamps is not { Length: 1 })
        {
            context.Fail("Invalid account claims.");
            return;
        }

        var users = context.HttpContext.RequestServices.GetRequiredService<UserManager<AppUser>>();
        var user = await users.FindByIdAsync(ids[0]);
        if (user == null || string.IsNullOrEmpty(user.SecurityStamp) || AccountVersion(user.SecurityStamp) != stamps[0] ||
            !HasValidRole(user, await users.GetRolesAsync(user), roles[0]))
            context.Fail("Account or role is no longer valid.");
    }

    internal static bool HasValidRole(AppUser user, IList<string> roles, string role)
    {
        return roles.Count == 1 && roles[0] == role &&
            Enum.GetNames<UserRole>().Contains(role, StringComparer.Ordinal) &&
            user.PatientId.HasValue == (role == nameof(UserRole.Patient));
    }
}
