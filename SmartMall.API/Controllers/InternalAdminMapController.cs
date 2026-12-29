
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;

namespace SmartMall.API.Controllers
{
    // Handles internal map management requests
    // forwarded from the Admin Backend.
    [ApiController]
    [Route("internal/admin/map")]
    public class InternalAdminMapController : ControllerBase
    {
        private readonly AppDbContext _context;

        // Inject the Main SmartMall database context.
        public InternalAdminMapController(AppDbContext context)
        {
            _context = context;
        }

        // GET: internal/admin/map/nodes
        // Retrieves existing map nodes from the database.
        [HttpGet("nodes")]
        public async Task<IActionResult> GetMapNodes()
        {
            // Retrieve map nodes without tracking database changes.
            var nodes = await _context.MapNodes
                .AsNoTracking()
                .Select(node => new
                {
                    node.Id,
                    node.Name,
                    node.X,
                    node.Y,
                    node.FloorId
                })
                .ToListAsync();

            // Return the existing map node information.
            return Ok(nodes);
        }
    }
}
