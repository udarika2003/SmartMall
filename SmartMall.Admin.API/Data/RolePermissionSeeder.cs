

using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SmartMall.Admin.API.Models;

namespace SmartMall.Admin.API.Data
{
    public static class RolePermissionSeeder
    {
        public static async Task SeedRolePermissionsAsync(
            AdminDbContext context,
            RoleManager<IdentityRole> roleManager)
        {
            // Define permissions for each role
            var rolePermissions = new Dictionary<string, string[]>
            {
                // Full access
                ["MallOwner"] = await GetAllPermissions(context),

                // Overall mall operations
                // MallManager does not get Parking, Promotions or Maps access.
                ["MallManager"] = new[]
                {
                    "dashboard.view",

                    // Shops
                    "shops.view",
                    "shops.manage",

                    // Categories
                    "categories.view",
                    "categories.manage",

                    // Food and Dining
                    "dining.view",
                    "dining.manage",

                    // Entertainment
                    "entertainment.view",
                    "entertainment.manage",

                    // Facilities
                    "facilities.view",
                    "facilities.manage",

                    "mapnodes.view",

                    "promotions.view",
                    "promotions.manage",


                    // Audit Logs
                    "audit.view"
                },

                // Technical administration
                ["TechnicalOfficer"] = new[]
                {
                    "dashboard.view",
                    "system.view",
                    "system.manage",
                    "maps.manage",
                    "audit.view"
                },

                // Marketing operations
                ["MarketingManager"] = new[]
                {
                    "dashboard.view",
                    "promotions.view",
                    "promotions.manage"
                },

                // Parking operations
                ["ParkingManager"] = new[]
                {
                    "dashboard.view",
                    "parking.view",
                    "parking.manage"
                },

                // Security operations
                ["SecurityOfficer"] = new[]
                {
                    "dashboard.view",
                    "security.view",
                    "security.manage",
                    "parking.view"
                }
            };

            // Load all permissions from database
            var permissions = await context.Permissions
                .ToDictionaryAsync(p => p.Name, p => p.Id);

            foreach (var roleEntry in rolePermissions)
            {
                var role = await roleManager.FindByNameAsync(roleEntry.Key);

                if (role == null)
                {
                    throw new InvalidOperationException(
                        $"Role '{roleEntry.Key}' does not exist.");
                }

                // Assign missing permissions
                foreach (var permissionName in roleEntry.Value)
                {
                    if (!permissions.TryGetValue(
                        permissionName, out var permissionId))
                    {
                        throw new InvalidOperationException(
                            $"Permission '{permissionName}' does not exist.");
                    }

                    bool exists = await context.RolePermissions.AnyAsync(
                        rp => rp.RoleId == role.Id &&
                              rp.PermissionId == permissionId);

                    if (!exists)
                    {
                        context.RolePermissions.Add(new RolePermission
                        {
                            RoleId = role.Id,
                            PermissionId = permissionId
                        });
                    }
                }

                // Remove unwanted permissions only from MallManager
                if (roleEntry.Key == "MallManager")
                {
                    var allowedPermissionIds = roleEntry.Value
                        .Select(name => permissions[name])
                        .ToHashSet();

                    var unwantedPermissions = await context.RolePermissions
                        .Where(rp =>
                            rp.RoleId == role.Id &&
                            !allowedPermissionIds.Contains(rp.PermissionId))
                        .ToListAsync();

                    context.RolePermissions.RemoveRange(
                        unwantedPermissions);
                }
            }

            await context.SaveChangesAsync();
        }

        private static async Task<string[]> GetAllPermissions(
            AdminDbContext context)
        {
            return await context.Permissions
                .Select(p => p.Name)
                .ToArrayAsync();
        }
    }
}
