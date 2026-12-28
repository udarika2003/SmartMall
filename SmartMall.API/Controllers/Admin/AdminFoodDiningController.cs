

using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;
using SmartMall.API.DTOs;
using SmartMall.API.Models;
using SmartMall.API.DTOs.FoodDining;
using System.Globalization;

namespace SmartMall.API.Controllers.Admin
{
    [ApiController]
    [Route("internal/admin/food-dining")]
    public class AdminFoodDiningController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AdminFoodDiningController(AppDbContext context)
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
        private async Task<bool> IsUnitNumberAlreadyUsed(
            int floorId,
            string unitNumber,
            int? currentFoodDiningId = null)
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

            // Check active Entertainment
            var entertainmentExists = await _context.Entertainment
                .AnyAsync(e =>
                    !e.IsDeleted &&
                    e.FloorId == floorId &&
                    e.UnitNumber != null &&
                    e.UnitNumber.Trim().ToLower() == normalizedUnit);

            if (entertainmentExists)
                return true;

            // Check active Food Dining
            // Exclude current Food Dining during Update.
            var foodDiningExists = await _context.FoodDining
                .AnyAsync(f =>
                    !f.IsDeleted &&
                    f.FloorId == floorId &&
                    f.UnitNumber != null &&
                    f.UnitNumber.Trim().ToLower() == normalizedUnit &&
                    (!currentFoodDiningId.HasValue ||
                     f.Id != currentFoodDiningId.Value));

            return foodDiningExists;
        }

        // CHECK MAP NODE ACROSS ALL ENTITIES
        private async Task<bool> IsMapNodeAlreadyUsed(
            int mapNodeId,
            int? currentFoodDiningId = null)
        {
            // Check active Shops
            var shopExists = await _context.Shops
                .AnyAsync(s =>
                    !s.IsDeleted &&
                    s.MapNodeId == mapNodeId);

            if (shopExists)
                return true;

            // Check active Entertainment
            var entertainmentExists = await _context.Entertainment
                .AnyAsync(e =>
                    !e.IsDeleted &&
                    e.MapNodeId == mapNodeId);

            if (entertainmentExists)
                return true;

            // Check Facilities
            var facilityExists = await _context.Facilities
                .AnyAsync(f =>
                    f.MapNodeId == mapNodeId);

            if (facilityExists)
                return true;

            // Check active Food Dining
            // Exclude current Food Dining during Update.
            var foodDiningExists = await _context.FoodDining
                .AnyAsync(f =>
                    !f.IsDeleted &&
                    f.MapNodeId == mapNodeId &&
                    (!currentFoodDiningId.HasValue ||
                     f.Id != currentFoodDiningId.Value));

            return foodDiningExists;
        }

        // GET ALL ACTIVE FOOD DINING
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var foodDining = await _context.FoodDining
                .AsNoTracking()
                .Where(f => !f.IsDeleted)
                .Select(f => new
                {
                    f.Id,
                    f.Name,
                    f.Description,
                    f.ImageUrl,
                    f.UnitNumber,
                    f.FloorId,
                    f.CategoryId,
                    f.MapNodeId,
                    f.OpenTime,
                    f.CloseTime,
                    f.HotlineNumber
                })
                .ToListAsync();

            return Ok(foodDining);
        }

        // CREATE FOOD DINING
        [HttpPost]
        public async Task<IActionResult> Create(FoodDiningDTO dto)
        {
            if (dto == null)
            {
                return BadRequest(new
                {
                    message = "Invalid food dining data."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.Name) ||
                string.IsNullOrWhiteSpace(dto.UnitNumber))
            {
                return BadRequest(new
                {
                    message = "Food dining name and unit number are required."
                });
            }

            if (dto.FloorId <= 0 || dto.CategoryId <= 0)
            {
                return BadRequest(new
                {
                    message = "Valid FloorId and CategoryId are required."
                });
            }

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

            // Validate Floor
            if (!await _context.Floors.AnyAsync(f => f.Id == dto.FloorId))
            {
                return BadRequest(new
                {
                    message = "Selected floor does not exist."
                });
            }

            // Validate Food Category
            var validFoodCategory = await _context.Categories
                .AnyAsync(c =>
                    c.Id == dto.CategoryId &&
                    c.CategoryType != null &&
                    c.CategoryType.ToLower() == "food");

            if (!validFoodCategory)
            {
                return BadRequest(new
                {
                    message = "Selected category is not a valid Food category."
                });
            }

            // CHECK UNIT NUMBER ACROSS ALL BUSINESS TYPES
            var duplicateUnit = await IsUnitNumberAlreadyUsed(
                dto.FloorId,
                dto.UnitNumber
            );

            if (duplicateUnit)
            {
                return Conflict(new
                {
                    message = "This unit number is already assigned to a Shop, Entertainment or another Food Dining store on the selected floor."
                });
            }

            // VALIDATE MAP NODE AND FLOOR
            if (dto.MapNodeId.HasValue)
            {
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

                // CHECK MAP NODE ACROSS ALL ENTITIES
                var duplicateMapNode = await IsMapNodeAlreadyUsed(
                    dto.MapNodeId.Value
                );

                if (duplicateMapNode)
                {
                    return Conflict(new
                    {
                        message = "This map node is already assigned to another Shop, Entertainment, Facility or Food Dining store."
                    });
                }
            }

            var foodStore = new FoodDining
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

                HotlineNumber = dto.HotlineNumber,
                IsDeleted = false
            };

            _context.FoodDining.Add(foodStore);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Food dining store created successfully.",
                foodDiningId = foodStore.Id
            });
        }

        // UPDATE FOOD DINING
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id,
            FoodDiningDTO dto)
        {
            if (dto == null)
            {
                return BadRequest(new
                {
                    message = "Invalid food dining data."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.Name) ||
                string.IsNullOrWhiteSpace(dto.UnitNumber))
            {
                return BadRequest(new
                {
                    message = "Food dining name and unit number are required."
                });
            }

            if (dto.FloorId <= 0 || dto.CategoryId <= 0)
            {
                return BadRequest(new
                {
                    message = "Valid FloorId and CategoryId are required."
                });
            }

            var foodStore = await _context.FoodDining
                .FirstOrDefaultAsync(f =>
                    f.Id == id &&
                    !f.IsDeleted);

            if (foodStore == null)
            {
                return NotFound(new
                {
                    message = "Active food dining store not found."
                });
            }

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

            // Validate Floor
            if (!await _context.Floors.AnyAsync(f => f.Id == dto.FloorId))
            {
                return BadRequest(new
                {
                    message = "Selected floor does not exist."
                });
            }

            // Validate Food Category
            var validFoodCategory = await _context.Categories
                .AnyAsync(c =>
                    c.Id == dto.CategoryId &&
                    c.CategoryType != null &&
                    c.CategoryType.ToLower() == "food");

            if (!validFoodCategory)
            {
                return BadRequest(new
                {
                    message = "Selected category is not a valid Food category."
                });
            }

            // CHECK UNIT NUMBER ACROSS ALL BUSINESS TYPES
            // Exclude current Food Dining record.
            var duplicateUnit = await IsUnitNumberAlreadyUsed(
                dto.FloorId,
                dto.UnitNumber,
                id
            );

            if (duplicateUnit)
            {
                return Conflict(new
                {
                    message = "This unit number is already assigned to a Shop, Entertainment or another Food Dining store on the selected floor."
                });
            }

            // VALIDATE MAP NODE AND FLOOR
            if (dto.MapNodeId.HasValue)
            {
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

                // CHECK MAP NODE ACROSS ALL ENTITIES
                // Exclude current Food Dining record.
                var duplicateMapNode = await IsMapNodeAlreadyUsed(
                    dto.MapNodeId.Value,
                    id
                );

                if (duplicateMapNode)
                {
                    return Conflict(new
                    {
                        message = "This map node is already assigned to another Shop, Entertainment, Facility or Food Dining store."
                    });
                }
            }

            foodStore.Name = dto.Name.Trim();
            foodStore.Description = dto.Description;
            foodStore.ImageUrl = dto.ImageUrl;
            foodStore.UnitNumber = dto.UnitNumber.Trim();
            foodStore.FloorId = dto.FloorId;
            foodStore.CategoryId = dto.CategoryId;
            foodStore.MapNodeId = dto.MapNodeId;

            foodStore.OpenTime = openTime;
            foodStore.CloseTime = closeTime;

            foodStore.HotlineNumber = dto.HotlineNumber;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Food dining store updated successfully."
            });
        }

        // SOFT DELETE FOOD DINING + LINKED PROMOTIONS
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(
            int id,
            [FromBody] FoodDiningDeletionRequest request)
        {
            if (request == null)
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

                var foodStore = await _context.FoodDining
                    .FirstOrDefaultAsync(f =>
                        f.Id == id &&
                        !f.IsDeleted);

                if (foodStore == null)
                {
                    return NotFound(new
                    {
                        message = "Active food dining store not found."
                    });
                }

                foodStore.IsDeleted = true;

                var linkedPromotions = await _context.Promotions
                    .Where(p =>
                        p.FoodDiningId == id &&
                        !p.IsDeleted)
                    .ToListAsync();

                var deletedAt = DateTime.UtcNow;

                foreach (var promotion in linkedPromotions)
                {
                    promotion.IsDeleted = true;
                    promotion.IsActive = false;
                    promotion.DeletedBy =
                        $"{request.DeletedByName} ({request.DeletedByEmail})";

                    promotion.DeletedAt = deletedAt;

                    promotion.DeletionReason =
                        $"Automatically deleted because food dining outlet '{foodStore.Name}' was deleted.";
                }

                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                return Ok(new
                {
                    success = true,
                    message = "Food dining store and linked promotions deleted successfully.",
                    foodDiningId = id,
                    deletedPromotionsCount = linkedPromotions.Count
                });
            });
        }
    }
}
