



using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;
using SmartMall.API.DTOs;
using SmartMall.API.DTOs.Entertainment;
using SmartMall.API.Models;
using System.Globalization;

namespace SmartMall.API.Controllers.Admin
{
    [ApiController]
    [Route("internal/admin/entertainment")]
    public class AdminEntertainmentController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AdminEntertainmentController(AppDbContext context)
        {
            _context = context;
        }

        // NORMALIZE TIME TO hh.mm AM/PM
        private static string? NormalizeTime(string? time)
        {
            if (string.IsNullOrWhiteSpace(time))
                return null;

            time = time.Trim();

            string[] formats =
            {
                "H:mm",
                "HH:mm",
                "H:mm:ss",
                "HH:mm:ss",
                "h.mm tt",
                "hh.mm tt",
                "h.mmtt",
                "hh.mmtt",
                "h:mm tt",
                "hh:mm tt",
                "h:mmtt",
                "hh:mmtt"
            };

            if (DateTime.TryParseExact(
                time,
                formats,
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out DateTime parsedTime))
            {
                return parsedTime.ToString(
                    "hh.mm tt",
                    CultureInfo.InvariantCulture
                );
            }

            if (DateTime.TryParse(
                time,
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out parsedTime))
            {
                return parsedTime.ToString(
                    "hh.mm tt",
                    CultureInfo.InvariantCulture
                );
            }

            throw new ArgumentException(
                $"Invalid time format: {time}. Use a format such as 09:00 or 09.00 AM."
            );
        }

        // CHECK UNIT NUMBER ACROSS SHOP, FOOD DINING AND ENTERTAINMENT
        // Same UnitNumber cannot be used on the same Floor.
        private async Task<bool> IsUnitNumberAlreadyUsed(
            int floorId,
            string unitNumber,
            int? currentEntertainmentId = null)
        {
            var normalizedUnit = unitNumber.Trim().ToLower();

            // Check active Shops
            var shopExists = await _context.Shops
                .AnyAsync(s =>
                    !s.IsDeleted &&
                    s.FloorId == floorId &&
                    s.UnitNumber != null &&
                    s.UnitNumber.Trim().ToLower() == normalizedUnit);

            if (shopExists)
                return true;

            // Check active Food Dining
            var foodDiningExists = await _context.FoodDining
                .AnyAsync(f =>
                    !f.IsDeleted &&
                    f.FloorId == floorId &&
                    f.UnitNumber != null &&
                    f.UnitNumber.Trim().ToLower() == normalizedUnit);

            if (foodDiningExists)
                return true;

            // Check active Entertainment
            // Exclude current record during Update.
            var entertainmentExists = await _context.Entertainment
                .AnyAsync(e =>
                    !e.IsDeleted &&
                    e.FloorId == floorId &&
                    e.UnitNumber != null &&
                    e.UnitNumber.Trim().ToLower() == normalizedUnit &&
                    (!currentEntertainmentId.HasValue ||
                     e.Id != currentEntertainmentId.Value));

            return entertainmentExists;
        }

        // CHECK MAP NODE ACROSS ALL ENTITIES
        // One MapNode can only be assigned to one active entity.
        private async Task<bool> IsMapNodeAlreadyUsed(
            int mapNodeId,
            int? currentEntertainmentId = null)
        {
            // Check active Shops
            var shopExists = await _context.Shops
                .AnyAsync(s =>
                    !s.IsDeleted &&
                    s.MapNodeId == mapNodeId);

            if (shopExists)
                return true;

            // Check active Food Dining
            var foodDiningExists = await _context.FoodDining
                .AnyAsync(f =>
                    !f.IsDeleted &&
                    f.MapNodeId == mapNodeId);

            if (foodDiningExists)
                return true;

            // Check Facilities
            var facilityExists = await _context.Facilities
                .AnyAsync(f =>
                    f.MapNodeId == mapNodeId);

            if (facilityExists)
                return true;

            // Check active Entertainment
            // Exclude current record during Update.
            var entertainmentExists = await _context.Entertainment
                .AnyAsync(e =>
                    !e.IsDeleted &&
                    e.MapNodeId == mapNodeId &&
                    (!currentEntertainmentId.HasValue ||
                     e.Id != currentEntertainmentId.Value));

            return entertainmentExists;
        }

        // GET ALL ACTIVE ENTERTAINMENT
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var entertainment = await _context.Entertainment
                .AsNoTracking()
                .Where(e => !e.IsDeleted)
                .Select(e => new
                {
                    e.Id,
                    e.Name,
                    e.Description,
                    e.ImageUrl,
                    e.UnitNumber,
                    e.FloorId,
                    e.CategoryId,
                    e.MapNodeId,
                    e.OpenTime,
                    e.CloseTime,
                    e.Hotline
                })
                .ToListAsync();

            return Ok(entertainment);
        }

        // CREATE ENTERTAINMENT
        [HttpPost]
        public async Task<IActionResult> Create(EntertainmentDTO dto)
        {
            if (dto == null)
            {
                return BadRequest(new
                {
                    message = "Invalid entertainment data."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.Name) ||
                string.IsNullOrWhiteSpace(dto.UnitNumber))
            {
                return BadRequest(new
                {
                    message = "Entertainment name and unit number are required."
                });
            }

            if (dto.FloorId <= 0 || dto.CategoryId <= 0)
            {
                return BadRequest(new
                {
                    message = "Valid FloorId and CategoryId are required."
                });
            }

            // VALIDATE AND NORMALIZE TIME
            string? openTime;
            string? closeTime;

            try
            {
                openTime = NormalizeTime(dto.OpenTime);
                closeTime = NormalizeTime(dto.CloseTime);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new
                {
                    message = ex.Message
                });
            }

            // VALIDATE FLOOR
            var floorExists = await _context.Floors
                .AnyAsync(f => f.Id == dto.FloorId);

            if (!floorExists)
            {
                return BadRequest(new
                {
                    message = "Selected floor does not exist."
                });
            }

            // VALIDATE ENTERTAINMENT CATEGORY
            var validEntertainmentCategory = await _context.Categories
                .AnyAsync(c =>
                    c.Id == dto.CategoryId &&
                    c.CategoryType != null &&
                    c.CategoryType.ToLower() == "entertainment");

            if (!validEntertainmentCategory)
            {
                return BadRequest(new
                {
                    message = "Selected category is not a valid Entertainment category."
                });
            }

            // CHECK UNIT NUMBER ACROSS SHOP, FOOD DINING AND ENTERTAINMENT
            var duplicateUnit = await IsUnitNumberAlreadyUsed(
                dto.FloorId,
                dto.UnitNumber
            );

            if (duplicateUnit)
            {
                return Conflict(new
                {
                    message = "This unit number is already assigned to a Shop, Food Dining or Entertainment business on the selected floor."
                });
            }

            // VALIDATE MAP NODE
            if (dto.MapNodeId.HasValue)
            {
                // MapNode must belong to the selected Floor.
                var mapNodeExists = await _context.MapNodes
                    .AnyAsync(m =>
                        m.Id == dto.MapNodeId.Value &&
                        m.FloorId == dto.FloorId);

                if (!mapNodeExists)
                {
                    return BadRequest(new
                    {
                        message = "Selected map node does not exist or does not belong to the selected floor."
                    });
                }

                // CHECK MAP NODE DUPLICATION
                var duplicateMapNode = await IsMapNodeAlreadyUsed(
                    dto.MapNodeId.Value
                );

                if (duplicateMapNode)
                {
                    return Conflict(new
                    {
                        message = "This map node is already assigned to another Shop, Food Dining, Facility or Entertainment."
                    });
                }
            }

            // CREATE ENTERTAINMENT
            var entertainment = new EntertainmentModel
            {
                Name = dto.Name.Trim(),
                Description = dto.Description,
                ImageUrl = dto.ImageUrl,
                UnitNumber = dto.UnitNumber.Trim(),
                FloorId = dto.FloorId,
                CategoryId = dto.CategoryId,
                MapNodeId = dto.MapNodeId,

                OpenTime = openTime,
                CloseTime = closeTime,

                Hotline = dto.Hotline,
                IsDeleted = false
            };

            _context.Entertainment.Add(entertainment);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Entertainment created successfully.",
                entertainmentId = entertainment.Id
            });
        }

        // UPDATE ENTERTAINMENT
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id,
            EntertainmentDTO dto)
        {
            if (dto == null)
            {
                return BadRequest(new
                {
                    message = "Invalid entertainment data."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.Name) ||
                string.IsNullOrWhiteSpace(dto.UnitNumber))
            {
                return BadRequest(new
                {
                    message = "Entertainment name and unit number are required."
                });
            }

            if (dto.FloorId <= 0 || dto.CategoryId <= 0)
            {
                return BadRequest(new
                {
                    message = "Valid FloorId and CategoryId are required."
                });
            }

            // FIND ACTIVE ENTERTAINMENT
            var entertainment = await _context.Entertainment
                .FirstOrDefaultAsync(e =>
                    e.Id == id &&
                    !e.IsDeleted);

            if (entertainment == null)
            {
                return NotFound(new
                {
                    message = "Active entertainment record not found."
                });
            }

            // VALIDATE AND NORMALIZE TIME
            string? openTime;
            string? closeTime;

            try
            {
                openTime = NormalizeTime(dto.OpenTime);
                closeTime = NormalizeTime(dto.CloseTime);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new
                {
                    message = ex.Message
                });
            }

            // VALIDATE FLOOR
            var floorExists = await _context.Floors
                .AnyAsync(f => f.Id == dto.FloorId);

            if (!floorExists)
            {
                return BadRequest(new
                {
                    message = "Selected floor does not exist."
                });
            }

            // VALIDATE ENTERTAINMENT CATEGORY
            var validEntertainmentCategory = await _context.Categories
                .AnyAsync(c =>
                    c.Id == dto.CategoryId &&
                    c.CategoryType != null &&
                    c.CategoryType.ToLower() == "entertainment");

            if (!validEntertainmentCategory)
            {
                return BadRequest(new
                {
                    message = "Selected category is not a valid Entertainment category."
                });
            }

            // CHECK UNIT NUMBER
            // Current Entertainment ID is excluded.
            var duplicateUnit = await IsUnitNumberAlreadyUsed(
                dto.FloorId,
                dto.UnitNumber,
                id
            );

            if (duplicateUnit)
            {
                return Conflict(new
                {
                    message = "This unit number is already assigned to a Shop, Food Dining or another Entertainment business on the selected floor."
                });
            }

            // VALIDATE MAP NODE
            if (dto.MapNodeId.HasValue)
            {
                // MapNode must belong to the selected Floor.
                var mapNodeExists = await _context.MapNodes
                    .AnyAsync(m =>
                        m.Id == dto.MapNodeId.Value &&
                        m.FloorId == dto.FloorId);

                if (!mapNodeExists)
                {
                    return BadRequest(new
                    {
                        message = "Selected map node does not exist or does not belong to the selected floor."
                    });
                }

                // CHECK MAP NODE DUPLICATION
                // Current Entertainment ID is excluded.
                var duplicateMapNode = await IsMapNodeAlreadyUsed(
                    dto.MapNodeId.Value,
                    id
                );

                if (duplicateMapNode)
                {
                    return Conflict(new
                    {
                        message = "This map node is already assigned to another Shop, Food Dining, Facility or Entertainment."
                    });
                }
            }

            // UPDATE ENTERTAINMENT
            entertainment.Name = dto.Name.Trim();
            entertainment.Description = dto.Description;
            entertainment.ImageUrl = dto.ImageUrl;
            entertainment.UnitNumber = dto.UnitNumber.Trim();
            entertainment.FloorId = dto.FloorId;
            entertainment.CategoryId = dto.CategoryId;
            entertainment.MapNodeId = dto.MapNodeId;

            entertainment.OpenTime = openTime;
            entertainment.CloseTime = closeTime;

            entertainment.Hotline = dto.Hotline;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Entertainment updated successfully."
            });
        }

        // SOFT DELETE ENTERTAINMENT + LINKED PROMOTIONS
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(
            int id,
            [FromBody] EntertainmentDeletionRequest request)
        {
            if (request == null ||
                string.IsNullOrWhiteSpace(request.DeletedByName) ||
                string.IsNullOrWhiteSpace(request.DeletedByEmail))
            {
                return BadRequest(new
                {
                    message = "Deletion user information is required."
                });
            }

            var strategy = _context.Database.CreateExecutionStrategy();

            return await strategy.ExecuteAsync<IActionResult>(async () =>
            {
                await using var transaction =
                    await _context.Database.BeginTransactionAsync();

                var entertainment = await _context.Entertainment
                    .FirstOrDefaultAsync(e =>
                        e.Id == id &&
                        !e.IsDeleted);

                if (entertainment == null)
                {
                    return NotFound(new
                    {
                        message = "Active entertainment record not found."
                    });
                }

                // SOFT DELETE ENTERTAINMENT
                entertainment.IsDeleted = true;

                // FIND ACTIVE PROMOTIONS LINKED TO THIS ENTERTAINMENT
                var linkedPromotions = await _context.Promotions
                    .Where(p =>
                        p.EntertainmentId == id &&
                        !p.IsDeleted)
                    .ToListAsync();

                var deletedAt = DateTime.UtcNow;

                var deletedBy =
                    $"{request.DeletedByName} ({request.DeletedByEmail})";

                foreach (var promotion in linkedPromotions)
                {
                    promotion.IsDeleted = true;
                    promotion.IsActive = false;
                    promotion.DeletedBy = deletedBy;
                    promotion.DeletedAt = deletedAt;

                    promotion.DeletionReason =
                        $"Automatically deleted because entertainment '{entertainment.Name}' was deleted.";
                }

                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                return Ok(new
                {
                    success = true,
                    message = "Entertainment and linked promotions deleted successfully.",
                    entertainmentId = id,
                    deletedPromotionsCount = linkedPromotions.Count
                });
            });
        }
    }
}
