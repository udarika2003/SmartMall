

using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;
using SmartMall.API.DTOs;
using SmartMall.API.DTOs.Shops;
using SmartMall.API.Models;
using System.Globalization;

namespace SmartMall.API.Controllers.Admin
{
    [ApiController]
    [Route("internal/admin/shops")]
    public class AdminShopsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AdminShopsController(AppDbContext context)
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
            int? currentShopId = null)
        {
            var normalizedUnit = unitNumber.Trim().ToLower();

            // Check active Shops
            // Exclude current Shop during Update.
            var shopExists = await _context.Shops
                .AnyAsync(s =>
                    !s.IsDeleted &&
                    s.FloorId == floorId &&
                    s.UnitNumber != null &&
                    s.UnitNumber.Trim().ToLower() == normalizedUnit &&
                    (!currentShopId.HasValue ||
                     s.Id != currentShopId.Value));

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
            var entertainmentExists = await _context.Entertainment
                .AnyAsync(e =>
                    !e.IsDeleted &&
                    e.FloorId == floorId &&
                    e.UnitNumber != null &&
                    e.UnitNumber.Trim().ToLower() == normalizedUnit);

            return entertainmentExists;
        }

        // CHECK MAP NODE ACROSS ALL ENTITIES
        private async Task<bool> IsMapNodeAlreadyUsed(
            int mapNodeId,
            int? currentShopId = null)
        {
            // Check active Shops
            // Exclude current Shop during Update.
            var shopExists = await _context.Shops
                .AnyAsync(s =>
                    !s.IsDeleted &&
                    s.MapNodeId == mapNodeId &&
                    (!currentShopId.HasValue ||
                     s.Id != currentShopId.Value));

            if (shopExists)
                return true;

            // Check active Food Dining
            var foodDiningExists = await _context.FoodDining
                .AnyAsync(f =>
                    !f.IsDeleted &&
                    f.MapNodeId == mapNodeId);

            if (foodDiningExists)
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

            return facilityExists;
        }

        // GET ALL ACTIVE SHOPS
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var shops = await _context.Shops
                .AsNoTracking()
                .Where(s => !s.IsDeleted)
                .Select(s => new
                {
                    s.Id,
                    s.Name,
                    s.Description,
                    s.ImageUrl,
                    s.UnitNumber,
                    s.FloorId,
                    s.CategoryId,
                    s.MapNodeId,
                    s.OpenTime,
                    s.CloseTime,
                    s.HotlineNumber
                })
                .ToListAsync();

            return Ok(shops);
        }

        // CREATE SHOP
        [HttpPost]
        public async Task<IActionResult> Create(ShopDTO dto)
        {
            if (dto == null)
            {
                return BadRequest(new
                {
                    message = "Invalid shop data."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.Name) ||
                string.IsNullOrWhiteSpace(dto.UnitNumber))
            {
                return BadRequest(new
                {
                    message = "Shop name and unit number are required."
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
            if (!await _context.Floors.AnyAsync(f => f.Id == dto.FloorId))
            {
                return BadRequest(new
                {
                    message = "Selected floor does not exist."
                });
            }

            // VALIDATE SHOP CATEGORY
            var validShopCategory = await _context.Categories
                .AnyAsync(c =>
                    c.Id == dto.CategoryId &&
                    c.CategoryType != null &&
                    c.CategoryType.ToLower() == "shop");

            if (!validShopCategory)
            {
                return BadRequest(new
                {
                    message = "Selected category is not a valid Shop category."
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
                    message = "This unit number is already assigned to a Shop, Food Dining or Entertainment business on the selected floor."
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
                        message = "This map node is already assigned to another Shop, Food Dining, Entertainment or Facility."
                    });
                }
            }

            var shop = new Shop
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

            _context.Shops.Add(shop);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Shop created successfully.",
                shopId = shop.Id
            });
        }

        // UPDATE SHOP
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id,
            ShopDTO dto)
        {
            if (dto == null)
            {
                return BadRequest(new
                {
                    message = "Invalid shop data."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.Name) ||
                string.IsNullOrWhiteSpace(dto.UnitNumber))
            {
                return BadRequest(new
                {
                    message = "Shop name and unit number are required."
                });
            }

            if (dto.FloorId <= 0 || dto.CategoryId <= 0)
            {
                return BadRequest(new
                {
                    message = "Valid FloorId and CategoryId are required."
                });
            }

            var shop = await _context.Shops
                .FirstOrDefaultAsync(s =>
                    s.Id == id &&
                    !s.IsDeleted);

            if (shop == null)
            {
                return NotFound(new
                {
                    message = "Shop not found."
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
            if (!await _context.Floors.AnyAsync(f => f.Id == dto.FloorId))
            {
                return BadRequest(new
                {
                    message = "Selected floor does not exist."
                });
            }

            // VALIDATE SHOP CATEGORY
            var validShopCategory = await _context.Categories
                .AnyAsync(c =>
                    c.Id == dto.CategoryId &&
                    c.CategoryType != null &&
                    c.CategoryType.ToLower() == "shop");

            if (!validShopCategory)
            {
                return BadRequest(new
                {
                    message = "Selected category is not a valid Shop category."
                });
            }

            // CHECK UNIT NUMBER ACROSS ALL BUSINESS TYPES
            // Exclude current Shop record.
            var duplicateUnit = await IsUnitNumberAlreadyUsed(
                dto.FloorId,
                dto.UnitNumber,
                id
            );

            if (duplicateUnit)
            {
                return Conflict(new
                {
                    message = "This unit number is already assigned to a Shop, Food Dining or Entertainment business on the selected floor."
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
                // Exclude current Shop record.
                var duplicateMapNode = await IsMapNodeAlreadyUsed(
                    dto.MapNodeId.Value,
                    id
                );

                if (duplicateMapNode)
                {
                    return Conflict(new
                    {
                        message = "This map node is already assigned to another Shop, Food Dining, Entertainment or Facility."
                    });
                }
            }

            shop.Name = dto.Name.Trim();
            shop.Description = dto.Description;
            shop.ImageUrl = dto.ImageUrl;
            shop.UnitNumber = dto.UnitNumber.Trim();
            shop.FloorId = dto.FloorId;
            shop.CategoryId = dto.CategoryId;
            shop.MapNodeId = dto.MapNodeId;

            shop.OpenTime = openTime;
            shop.CloseTime = closeTime;

            shop.HotlineNumber = dto.HotlineNumber;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Shop updated successfully."
            });
        }

        // DELETE SHOP - SOFT DELETE SHOP AND RELATED PROMOTIONS
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(
            int id,
            [FromBody] ShopDeletionRequest request)
        {
            if (request == null ||
                string.IsNullOrWhiteSpace(request.DeletedByUserId) ||
                string.IsNullOrWhiteSpace(request.DeletedByName) ||
                string.IsNullOrWhiteSpace(request.DeletedByEmail))
            {
                return BadRequest(new
                {
                    message = "Valid deletion user details are required."
                });
            }

            var strategy = _context.Database.CreateExecutionStrategy();

            return await strategy.ExecuteAsync<IActionResult>(async () =>
            {
                await using var transaction =
                    await _context.Database.BeginTransactionAsync();

                var shop = await _context.Shops
                    .FirstOrDefaultAsync(s =>
                        s.Id == id &&
                        !s.IsDeleted);

                if (shop == null)
                {
                    return NotFound(new
                    {
                        message = "Shop not found or already deleted."
                    });
                }

                var relatedPromotions = await _context.Promotions
                    .Where(p =>
                        p.ShopId == id &&
                        !p.IsDeleted)
                    .ToListAsync();

                shop.IsDeleted = true;

                var deletedAt = DateTime.UtcNow;

                foreach (var promotion in relatedPromotions)
                {
                    promotion.IsDeleted = true;
                    promotion.IsActive = false;

                    promotion.DeletedBy =
                        $"{request.DeletedByName} ({request.DeletedByEmail})";

                    promotion.DeletedAt = deletedAt;

                    promotion.DeletionReason =
                        $"Automatically deleted because shop '{shop.Name}' was deleted.";
                }

                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                return Ok(new
                {
                    success = true,
                    message = "Shop and related promotions deleted successfully.",
                    shopId = shop.Id,
                    shopName = shop.Name,
                    deletedPromotionsCount = relatedPromotions.Count,
                    deletedBy = request.DeletedByName,
                    deletedAt = deletedAt
                });
            });
        }
    }
}
