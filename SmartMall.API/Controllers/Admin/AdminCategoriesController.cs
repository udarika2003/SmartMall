
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;
using SmartMall.API.DTOs;
using SmartMall.API.Models;

namespace SmartMall.API.Controllers.Admin
{
    [ApiController]
    [Route("internal/admin/categories")]
    public class AdminCategoriesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AdminCategoriesController(AppDbContext context)
        {
            _context = context;
        }

        // CHECK DUPLICATE CATEGORY NAME
        // Applies globally across Shop, Food Dining and Entertainment.
        // Excludes current category during Update.
        private async Task<bool> IsCategoryNameAlreadyUsed(
            string categoryName,
            int? currentCategoryId = null)
        {
            string normalizedName = categoryName.Trim().ToLower();

            return await _context.Categories
                .AnyAsync(c =>
                    !c.IsDeleted &&
                    c.Name.Trim().ToLower() == normalizedName &&
                    (!currentCategoryId.HasValue ||
                     c.Id != currentCategoryId.Value));
        }

        // GET ALL ACTIVE CATEGORIES
        // GET: internal/admin/categories
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var categories = await _context.Categories
                .AsNoTracking()
                .Where(c => !c.IsDeleted)
                .OrderBy(c => c.Name)
                .Select(c => new CategoryDTO
                {
                    Id = c.Id,
                    Name = c.Name,
                    CategoryType = c.CategoryType
                })
                .ToListAsync();

            return Ok(categories);
        }

        // CREATE CATEGORY
        // POST: internal/admin/categories
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] CategoryDTO dto)
        {
            if (dto == null ||
                string.IsNullOrWhiteSpace(dto.Name) ||
                string.IsNullOrWhiteSpace(dto.CategoryType))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Category name and category type are required."
                });
            }

            string categoryName = dto.Name.Trim();
            string categoryType = dto.CategoryType.Trim();

            // CHECK GLOBAL DUPLICATE CATEGORY NAME
            bool duplicateExists =
                await IsCategoryNameAlreadyUsed(categoryName);

            if (duplicateExists)
            {
                return Conflict(new
                {
                    success = false,
                    message = "This category name already exists."
                });
            }

            var category = new Category
            {
                Name = categoryName,
                CategoryType = categoryType,
                IsDeleted = false
            };

            _context.Categories.Add(category);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Category created successfully.",
                categoryId = category.Id
            });
        }

        // UPDATE CATEGORY
        // PUT: internal/admin/categories/5
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] CategoryDTO dto)
        {
            if (dto == null ||
                string.IsNullOrWhiteSpace(dto.Name) ||
                string.IsNullOrWhiteSpace(dto.CategoryType))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Category name and category type are required."
                });
            }

            var category = await _context.Categories
                .FirstOrDefaultAsync(c =>
                    c.Id == id &&
                    !c.IsDeleted);

            if (category == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Category not found."
                });
            }

            string categoryName = dto.Name.Trim();
            string categoryType = dto.CategoryType.Trim();

            // CHECK DUPLICATE, EXCLUDING CURRENT CATEGORY
            bool duplicateExists =
                await IsCategoryNameAlreadyUsed(categoryName, id);

            if (duplicateExists)
            {
                return Conflict(new
                {
                    success = false,
                    message = "This category name already exists."
                });
            }

            category.Name = categoryName;
            category.CategoryType = categoryType;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Category updated successfully."
            });
        }

        // DELETE CATEGORY - SOFT DELETE
        // DELETE: internal/admin/categories/5
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var category = await _context.Categories
                .FirstOrDefaultAsync(c =>
                    c.Id == id &&
                    !c.IsDeleted);

            if (category == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Category not found or already deleted."
                });
            }

            category.IsDeleted = true;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Category deleted successfully.",
                categoryId = category.Id,
                categoryName = category.Name
            });
        }
    }
}