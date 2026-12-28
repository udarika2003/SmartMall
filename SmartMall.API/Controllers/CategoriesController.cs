
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;
using SmartMall.API.Models;

namespace SmartMall.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CategoriesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public CategoriesController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/Categories
        // Return only active categories
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Category>>> GetCategories()
        {
            var categories = await _context.Categories
                .AsNoTracking()
                .Where(c => !c.IsDeleted)
                .OrderBy(c => c.Name)
                .ToListAsync();

            return Ok(categories);
        }

        // POST: api/Categories
        [HttpPost]
        public async Task<IActionResult> CreateCategory(
            [FromBody] Category category)
        {
            if (string.IsNullOrWhiteSpace(category.Name))
            {
                return BadRequest(new
                {
                    message = "Category name is required."
                });
            }

            category.Name = category.Name.Trim();

            // Global duplicate validation
            bool duplicateExists = await _context.Categories
                .AnyAsync(c =>
                    !c.IsDeleted &&
                    c.Name.ToLower() == category.Name.ToLower());

            if (duplicateExists)
            {
                return Conflict(new
                {
                    message = "This category name already exists."
                });
            }

            // Never allow a newly created category to be deleted
            category.IsDeleted = false;

            _context.Categories.Add(category);
            await _context.SaveChangesAsync();

            return Ok(category);
        }

        // PUT: api/Categories/5
        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateCategory(
            int id,
            [FromBody] Category updatedCategory)
        {
            if (string.IsNullOrWhiteSpace(updatedCategory.Name))
            {
                return BadRequest(new
                {
                    message = "Category name is required."
                });
            }

            var category = await _context.Categories
                .FirstOrDefaultAsync(c =>
                    c.Id == id && !c.IsDeleted);

            if (category == null)
            {
                return NotFound(new
                {
                    message = "Category not found."
                });
            }

            string newName = updatedCategory.Name.Trim();

            // Exclude current category from duplicate check
            bool duplicateExists = await _context.Categories
                .AnyAsync(c =>
                    c.Id != id &&
                    !c.IsDeleted &&
                    c.Name.ToLower() == newName.ToLower());

            if (duplicateExists)
            {
                return Conflict(new
                {
                    message = "This category name already exists."
                });
            }

            category.Name = newName;
            category.CategoryType = updatedCategory.CategoryType;

            await _context.SaveChangesAsync();

            return Ok(category);
        }

        // DELETE: api/Categories/5
        // Soft delete
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteCategory(int id)
        {
            var category = await _context.Categories
                .FirstOrDefaultAsync(c =>
                    c.Id == id && !c.IsDeleted);

            if (category == null)
            {
                return NotFound(new
                {
                    message = "Category not found."
                });
            }

            category.IsDeleted = true;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Category deleted successfully.",
                id = category.Id,
                name = category.Name
            });
        }
    }
}
