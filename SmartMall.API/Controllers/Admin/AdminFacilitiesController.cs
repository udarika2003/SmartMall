



using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;
using SmartMall.API.DTOs;
using SmartMall.API.Models;

namespace SmartMall.API.Controllers.Admin
{
    [ApiController]
    [Route("internal/admin/facilities")]
    public class AdminFacilitiesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AdminFacilitiesController(AppDbContext context)
        {
            _context = context;
        }

        // GET ALL FACILITIES
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var facilities = await _context.Facilities
                .AsNoTracking()
                .Select(f => new FacilityDTO
                {
                    Id = f.Id,
                    Name = f.Name,
                    LocationText = f.LocationText,
                    Description = f.Description,
                    IconUrl = f.IconUrl,
                    OpenTime = f.OpenTime,
                    CloseTime = f.CloseTime,
                    HotlineNumber = f.HotlineNumber,
                    FloorId = f.FloorId,
                    MapNodeId = f.MapNodeId,
                    MapX = f.MapNode != null ? f.MapNode.X : 0,
                    MapY = f.MapNode != null ? f.MapNode.Y : 0
                })
                .ToListAsync();

            return Ok(facilities);
        }

        // GET FLOORS
        [HttpGet("floors")]
        public async Task<IActionResult> GetFloors()
        {
            var floors = await _context.Floors
                .AsNoTracking()
                .Select(f => new
                {
                    f.Id,
                    f.Name
                })
                .ToListAsync();

            return Ok(floors);
        }

        // GET MAP NODES
        [HttpGet("map-nodes")]
        public async Task<IActionResult> GetMapNodes()
        {
            var nodes = await _context.MapNodes
                .AsNoTracking()
                .Select(m => new
                {
                    m.Id,
                    m.FloorId,
                    m.X,
                    m.Y
                })
                .ToListAsync();

            return Ok(nodes);
        }

        // CHECK MAP NODE ASSIGNMENT ACROSS ALL ENTITIES
        private async Task<string?> GetMapNodeAssignmentError(
            int mapNodeId,
            int? currentFacilityId = null)
        {
            // Check active Shops
            var assignedToShop = await _context.Shops
                .AnyAsync(s =>
                    !s.IsDeleted &&
                    s.MapNodeId == mapNodeId);

            if (assignedToShop)
            {
                return "This map node is already assigned to a shop.";
            }

            // Check active Food Dining
            var assignedToFoodDining = await _context.FoodDining
                .AnyAsync(f =>
                    !f.IsDeleted &&
                    f.MapNodeId == mapNodeId);

            if (assignedToFoodDining)
            {
                return "This map node is already assigned to a food dining location.";
            }

            // Check active Entertainment
            var assignedToEntertainment = await _context.Entertainment
                .AnyAsync(e =>
                    !e.IsDeleted &&
                    e.MapNodeId == mapNodeId);

            if (assignedToEntertainment)
            {
                return "This map node is already assigned to an entertainment location.";
            }

            // Check other Facilities
            var assignedToFacility = await _context.Facilities
                .AnyAsync(f =>
                    f.MapNodeId == mapNodeId &&
                    (!currentFacilityId.HasValue ||
                     f.Id != currentFacilityId.Value));

            if (assignedToFacility)
            {
                return "This map node is already assigned to another facility.";
            }

            return null;
        }

        // CREATE FACILITY
        [HttpPost]
        public async Task<IActionResult> Create(FacilityDTO dto)
        {
            if (dto == null ||
                string.IsNullOrWhiteSpace(dto.Name) ||
                string.IsNullOrWhiteSpace(dto.LocationText))
            {
                return BadRequest(new
                {
                    message = "Facility name and location text are required."
                });
            }

            // Validate Floor
            if (!dto.FloorId.HasValue ||
                !await _context.Floors.AnyAsync(
                    f => f.Id == dto.FloorId.Value))
            {
                return BadRequest(new
                {
                    message = "Please select a valid floor."
                });
            }

            // Validate MapNode belongs to selected Floor
            if (!dto.MapNodeId.HasValue ||
                !await _context.MapNodes.AnyAsync(m =>
                    m.Id == dto.MapNodeId.Value &&
                    m.FloorId == dto.FloorId.Value))
            {
                return BadRequest(new
                {
                    message = "Please select a valid map node from the selected floor."
                });
            }

            // Check MapNode across all entities
            var assignmentError = await GetMapNodeAssignmentError(
                dto.MapNodeId.Value);

            if (assignmentError != null)
            {
                return Conflict(new
                {
                    message = assignmentError
                });
            }

            var facility = new Facility
            {
                Name = dto.Name.Trim(),
                LocationText = dto.LocationText.Trim(),
                IconUrl = dto.IconUrl?.Trim() ?? string.Empty,
                FloorId = dto.FloorId,
                MapNodeId = dto.MapNodeId
            };

            _context.Facilities.Add(facility);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Facility created successfully.",
                facilityId = facility.Id
            });
        }

        // UPDATE FACILITY
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id,
            FacilityDTO dto)
        {
            if (dto == null ||
                string.IsNullOrWhiteSpace(dto.Name) ||
                string.IsNullOrWhiteSpace(dto.LocationText))
            {
                return BadRequest(new
                {
                    message = "Facility name and location text are required."
                });
            }

            var facility = await _context.Facilities
                .FirstOrDefaultAsync(f => f.Id == id);

            if (facility == null)
            {
                return NotFound(new
                {
                    message = "Facility not found."
                });
            }

            // Validate Floor
            if (!dto.FloorId.HasValue ||
                !await _context.Floors.AnyAsync(
                    f => f.Id == dto.FloorId.Value))
            {
                return BadRequest(new
                {
                    message = "Please select a valid floor."
                });
            }

            // Validate MapNode belongs to selected Floor
            if (!dto.MapNodeId.HasValue ||
                !await _context.MapNodes.AnyAsync(m =>
                    m.Id == dto.MapNodeId.Value &&
                    m.FloorId == dto.FloorId.Value))
            {
                return BadRequest(new
                {
                    message = "Please select a valid map node from the selected floor."
                });
            }

            // Check MapNode across all entities.
            // Exclude current Facility during Update.
            var assignmentError = await GetMapNodeAssignmentError(
                dto.MapNodeId.Value,
                id);

            if (assignmentError != null)
            {
                return Conflict(new
                {
                    message = assignmentError
                });
            }

            facility.Name = dto.Name.Trim();
            facility.LocationText = dto.LocationText.Trim();
            facility.IconUrl = dto.IconUrl?.Trim() ?? string.Empty;
            facility.FloorId = dto.FloorId;
            facility.MapNodeId = dto.MapNodeId;

            // Preserve existing optional fields:
            // Description, OpenTime, CloseTime and HotlineNumber.

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Facility updated successfully."
            });
        }

        // DELETE FACILITY
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var facility = await _context.Facilities
                .FirstOrDefaultAsync(f => f.Id == id);

            if (facility == null)
            {
                return NotFound(new
                {
                    message = "Facility not found."
                });
            }

            _context.Facilities.Remove(facility);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Facility deleted successfully."
            });
        }
    }
}
