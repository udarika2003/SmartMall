using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;
using SmartMall.API.DTOs; 
using SmartMall.API.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace SmartMall.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PromotionsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public PromotionsController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/Promotions
        // Retrieve active promotions with their category and business details.
        [HttpGet]
        public async Task<ActionResult<IEnumerable<PromotionDTO>>> GetPromotions(
    [FromQuery] string? categoryType)
        {
            var now = DateTime.UtcNow;

            var query = _context.Promotions
                .Include(p => p.Category)
                .Include(p => p.Shop)
                .Include(p => p.FoodDining)
                .Include(p => p.Entertainment)
                .Where(p =>
                    p.IsActive &&
                    !p.IsDeleted &&
                    (!p.ValidUntil.HasValue || p.ValidUntil.Value > now));

            if (!string.IsNullOrWhiteSpace(categoryType) &&
                !categoryType.Equals("All", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(p =>
                    p.Category != null &&
                    p.Category.CategoryType.ToLower() == categoryType.ToLower());
            }

            var list = await query.ToListAsync();

            var dtoList = list.Select(p => new PromotionDTO
            {
                Id = p.Id,
                Title = p.Title ?? string.Empty,
                Description = p.Description ?? string.Empty,

                // Get image from the linked business
                ImageUrl =
                    p.Shop?.ImageUrl ??
                    p.FoodDining?.ImageUrl ??
                    p.Entertainment?.ImageUrl,

                ValidFrom = p.ValidFrom,
                ValidUntil = p.ValidUntil,
                IsActive = p.IsActive,

                CategoryId = p.CategoryId,

                Category = p.Category != null
                    ? new CategoryDTO
                    {
                        Id = p.Category.Id,
                        Name = p.Category.Name,
                        CategoryType = p.Category.CategoryType
                    }
                    : null,

                StoreName = p.StoreName ?? string.Empty,
                MapNodeId = p.MapNodeId
            }).ToList();

            return Ok(dtoList);
        }
        // POST: api/Promotions
        // Create a promotion.
        [HttpPost]
        public async Task<ActionResult> CreatePromotion(Promotion promotion)
        {
            _context.Promotions.Add(promotion);
            await _context.SaveChangesAsync();

            return Ok(promotion);
        }
    }
}