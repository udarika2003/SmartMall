
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;
using SmartMall.API.DTOs.Promotions;
using SmartMall.API.Models;

namespace SmartMall.API.Controllers.Admin
{
    [ApiController]
    [Route("internal/admin/promotions")]
    public class AdminPromotionsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AdminPromotionsController(AppDbContext context)
        {
            _context = context;
        }

        // ==========================================
        // GET ALL PROMOTIONS
        // Excludes soft-deleted promotions.
        // Image is always taken from the linked business.
        // ==========================================

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var promotions = await _context.Promotions
                .AsNoTracking()
                .Include(p => p.Category)
                .Include(p => p.Shop)
                .Include(p => p.FoodDining)
                .Include(p => p.Entertainment)
                .Where(p => !p.IsDeleted)
                .OrderByDescending(p => p.Id)
                .ToListAsync();

            var result = promotions.Select(p => new
            {
                p.Id,
                p.Title,
                p.Description,

                // Automatically use the linked business image.
                ImageUrl = ResolveImageUrl(p),

                p.ValidFrom,
                p.ValidUntil,
                p.IsActive,
                p.CategoryId,

                CategoryName = p.Category?.Name,
                CategoryType = p.Category?.CategoryType,

                p.ShopId,
                p.FoodDiningId,
                p.EntertainmentId,

                BusinessType = GetBusinessType(p),
                BusinessName = GetBusinessName(p),

                StoreName = p.StoreName
                    ?? GetBusinessName(p)
                    ?? string.Empty,

                p.MapNodeId,

                BusinessImageUrl = GetBusinessImageUrl(p)
            });

            return Ok(result);
        }

        // ==========================================
        // GET PROMOTION HISTORY
        // Returns soft-deleted promotions.
        // ==========================================

        [HttpGet("history")]
        public async Task<IActionResult> GetHistory()
        {
            var promotions = await _context.Promotions
                .AsNoTracking()
                .Include(p => p.Category)
                .Include(p => p.Shop)
                .Include(p => p.FoodDining)
                .Include(p => p.Entertainment)
                .Where(p => p.IsDeleted)
                .OrderByDescending(p => p.DeletedAt)
                .ToListAsync();

            var result = promotions.Select(p => new
            {
                p.Id,
                p.Title,
                p.Description,

                // Current image of the linked business.
                ImageUrl = ResolveImageUrl(p),

                p.ValidFrom,
                p.ValidUntil,
                p.IsActive,
                p.CategoryId,

                CategoryName = p.Category?.Name,
                CategoryType = p.Category?.CategoryType,

                p.ShopId,
                p.FoodDiningId,
                p.EntertainmentId,

                BusinessType = GetBusinessType(p),
                BusinessName = GetBusinessName(p),

                StoreName = p.StoreName
                    ?? GetBusinessName(p)
                    ?? string.Empty,

                p.MapNodeId,

                p.IsDeleted,
                p.DeletedBy,
                p.DeletedAt,
                p.DeletionReason
            });

            return Ok(result);
        }

        // ==========================================
        // CREATE PROMOTION
        // ==========================================

        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] AdminPromotionRequestDto dto)
        {
            if (dto == null)
            {
                return BadRequest(new
                {
                    message = "Invalid promotion data."
                });
            }

            var validationError = await ValidatePromotion(dto);

            if (validationError != null)
            {
                return BadRequest(new
                {
                    message = validationError
                });
            }

            var promotion = new Promotion
            {
                Title = dto.Title.Trim(),
                Description = dto.Description.Trim(),

                // No custom promotion image is stored.
                // Image is resolved from the linked business.
                ImageUrl = null,

                ValidFrom = dto.ValidFrom,
                ValidUntil = dto.ValidUntil,

                IsActive = dto.IsActive,
                CategoryId = dto.CategoryId,

                ShopId = dto.ShopId,
                FoodDiningId = dto.FoodDiningId,
                EntertainmentId = dto.EntertainmentId,

                StoreName = dto.StoreName?.Trim(),
                MapNodeId = dto.MapNodeId,

                IsDeleted = false,
                DeletedBy = null,
                DeletedAt = null,
                DeletionReason = null
            };

            _context.Promotions.Add(promotion);

            await _context.SaveChangesAsync();

            // Load linked business details for image resolution.
            await _context.Entry(promotion)
                .Reference(p => p.Shop)
                .LoadAsync();

            await _context.Entry(promotion)
                .Reference(p => p.FoodDining)
                .LoadAsync();

            await _context.Entry(promotion)
                .Reference(p => p.Entertainment)
                .LoadAsync();

            return Ok(new
            {
                message = "Promotion created successfully.",
                id = promotion.Id,
                imageUrl = ResolveImageUrl(promotion)
            });
        }

        // ==========================================
        // UPDATE PROMOTION
        // ==========================================

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] AdminPromotionRequestDto dto)
        {
            if (dto == null)
            {
                return BadRequest(new
                {
                    message = "Invalid promotion data."
                });
            }

            var promotion = await _context.Promotions
                .FirstOrDefaultAsync(p =>
                    p.Id == id &&
                    !p.IsDeleted);

            if (promotion == null)
            {
                return NotFound(new
                {
                    message = "Promotion not found."
                });
            }

            var validationError = await ValidatePromotion(dto);

            if (validationError != null)
            {
                return BadRequest(new
                {
                    message = validationError
                });
            }

            promotion.Title = dto.Title.Trim();
            promotion.Description = dto.Description.Trim();

            // Always clear any previously stored custom image.
            promotion.ImageUrl = null;

            promotion.ValidFrom = dto.ValidFrom;
            promotion.ValidUntil = dto.ValidUntil;

            promotion.IsActive = dto.IsActive;
            promotion.CategoryId = dto.CategoryId;

            promotion.ShopId = dto.ShopId;
            promotion.FoodDiningId = dto.FoodDiningId;
            promotion.EntertainmentId = dto.EntertainmentId;

            promotion.StoreName = dto.StoreName?.Trim();
            promotion.MapNodeId = dto.MapNodeId;

            await _context.SaveChangesAsync();

            // Reload navigation properties after changing business links.
            await _context.Entry(promotion)
                .Reference(p => p.Shop)
                .LoadAsync();

            await _context.Entry(promotion)
                .Reference(p => p.FoodDining)
                .LoadAsync();

            await _context.Entry(promotion)
                .Reference(p => p.Entertainment)
                .LoadAsync();

            return Ok(new
            {
                message = "Promotion updated successfully.",
                id = promotion.Id,
                imageUrl = ResolveImageUrl(promotion)
            });
        }

        // ==========================================
        // SOFT DELETE PROMOTION
        // ==========================================

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(
            int id,
            [FromBody] AdminPromotionDeletionRequestDto request)
        {
            if (request == null ||
                string.IsNullOrWhiteSpace(request.DeletedByUserId) ||
                string.IsNullOrWhiteSpace(request.DeletedByName) ||
                string.IsNullOrWhiteSpace(request.DeletedByEmail))
            {
                return BadRequest(new
                {
                    message = "Valid admin deletion details are required."
                });
            }

            var promotion = await _context.Promotions
                .FirstOrDefaultAsync(p =>
                    p.Id == id &&
                    !p.IsDeleted);

            if (promotion == null)
            {
                return NotFound(new
                {
                    message = "Promotion not found."
                });
            }

            promotion.IsDeleted = true;
            promotion.IsActive = false;

            promotion.DeletedBy =
                $"{request.DeletedByName} ({request.DeletedByEmail})";

            promotion.DeletedAt = DateTime.UtcNow;

            promotion.DeletionReason =
                string.IsNullOrWhiteSpace(request.DeletionReason)
                    ? "Promotion deleted by administrator."
                    : request.DeletionReason.Trim();

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Promotion deleted successfully.",
                promotionId = promotion.Id,
                deletedBy = promotion.DeletedBy,
                deletedAt = promotion.DeletedAt,
                deletionReason = promotion.DeletionReason
            });
        }

        // ==========================================
        // VALIDATE PROMOTION
        // ==========================================

        private async Task<string?> ValidatePromotion(
            AdminPromotionRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Title))
                return "Promotion title is required.";

            if (string.IsNullOrWhiteSpace(dto.Description))
                return "Promotion description is required.";

            if (dto.CategoryId <= 0)
                return "A valid CategoryId is required.";

            if (dto.ValidFrom.HasValue &&
                dto.ValidUntil.HasValue &&
                dto.ValidFrom.Value > dto.ValidUntil.Value)
            {
                return "ValidFrom cannot be later than ValidUntil.";
            }

            // A promotion can be linked to zero or one business.
            int linkedBusinessCount =
                (dto.ShopId.HasValue ? 1 : 0) +
                (dto.FoodDiningId.HasValue ? 1 : 0) +
                (dto.EntertainmentId.HasValue ? 1 : 0);

            if (linkedBusinessCount > 1)
            {
                return "A promotion can be linked to only one business.";
            }

            // Validate category.
            var category = await _context.Categories
                .AsNoTracking()
                .FirstOrDefaultAsync(c =>
                    c.Id == dto.CategoryId &&
                    !c.IsDeleted);

            if (category == null)
                return "Selected category does not exist or is deleted.";

            // Validate linked Shop.
            if (dto.ShopId.HasValue)
            {
                var shop = await _context.Shops
                    .AsNoTracking()
                    .FirstOrDefaultAsync(s =>
                        s.Id == dto.ShopId.Value &&
                        !s.IsDeleted);

                if (shop == null)
                    return "Selected Shop does not exist or is deleted.";

                if (!string.Equals(
                    category.CategoryType,
                    "shop",
                    StringComparison.OrdinalIgnoreCase))
                {
                    return "Selected category must be a Shop category.";
                }
            }

            // Validate linked Food Dining.
            if (dto.FoodDiningId.HasValue)
            {
                var foodDining = await _context.FoodDining
                    .AsNoTracking()
                    .FirstOrDefaultAsync(f =>
                        f.Id == dto.FoodDiningId.Value &&
                        !f.IsDeleted);

                if (foodDining == null)
                    return "Selected Food Dining outlet does not exist or is deleted.";

                if (!string.Equals(
                    category.CategoryType,
                    "food",
                    StringComparison.OrdinalIgnoreCase))
                {
                    return "Selected category must be a Food category.";
                }
            }

            // Validate linked Entertainment.
            if (dto.EntertainmentId.HasValue)
            {
                var entertainment = await _context.Entertainment
                    .AsNoTracking()
                    .FirstOrDefaultAsync(e =>
                        e.Id == dto.EntertainmentId.Value &&
                        !e.IsDeleted);

                if (entertainment == null)
                    return "Selected Entertainment business does not exist or is deleted.";

                if (!string.Equals(
                    category.CategoryType,
                    "entertainment",
                    StringComparison.OrdinalIgnoreCase))
                {
                    return "Selected category must be an Entertainment category.";
                }
            }

            return null;
        }

        // ==========================================
        // IMAGE RESOLUTION
        // ==========================================

        private static string? ResolveImageUrl(Promotion promotion)
        {
            // Never use Promotion.ImageUrl.
            // Always use the current linked business image.
            return GetBusinessImageUrl(promotion);
        }

        private static string? GetBusinessImageUrl(
            Promotion promotion)
        {
            return promotion.Shop?.ImageUrl
                ?? promotion.FoodDining?.ImageUrl
                ?? promotion.Entertainment?.ImageUrl;
        }

        // ==========================================
        // BUSINESS INFORMATION
        // ==========================================

        private static string? GetBusinessName(
            Promotion promotion)
        {
            return promotion.Shop?.Name
                ?? promotion.FoodDining?.Name
                ?? promotion.Entertainment?.Name;
        }

        private static string? GetBusinessType(
            Promotion promotion)
        {
            if (promotion.ShopId.HasValue)
                return "shop";

            if (promotion.FoodDiningId.HasValue)
                return "food";

            if (promotion.EntertainmentId.HasValue)
                return "entertainment";

            return null;
        }
    }
}
