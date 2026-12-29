

using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;

namespace SmartMall.API.Controllers.Admin
{
    [ApiController]
    [Route("internal/admin/dashboard")]
    public class AdminDashboardController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AdminDashboardController(AppDbContext context)
        {
            _context = context;
        }

        // GET: internal/admin/dashboard/mall-manager-summary
        [HttpGet("mall-manager-summary")]
        public async Task<IActionResult> GetMallManagerSummary()
        {
            // Count only active Shops
            var totalShops = await _context.Shops
                .AsNoTracking()
                .CountAsync(s => !s.IsDeleted);

            // Count only active Food Dining outlets
            var diningOutlets = await _context.FoodDining
                .AsNoTracking()
                .CountAsync(f => !f.IsDeleted);

            // Count only active Entertainment facilities
            var entertainmentFacilities = await _context.Entertainment
                .AsNoTracking()
                .CountAsync(e => !e.IsDeleted);

            // Facilities are physically deleted
            var totalFacilities = await _context.Facilities
                .AsNoTracking()
                .CountAsync();

            return Ok(new
            {
                totalShops,
                diningOutlets,
                entertainmentFacilities,
                totalFacilities
            });
        }
    }
}
