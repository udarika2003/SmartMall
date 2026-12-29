


using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartMall.Admin.API.Data;
using SmartMall.Admin.API.Models;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;

namespace SmartMall.Admin.API.Controllers
{
    [ApiController]
    [Route("api/categories")]
    public class CategoriesController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly AdminDbContext _context;

        public CategoriesController(
            IHttpClientFactory httpClientFactory,
            AdminDbContext context)
        {
            _httpClientFactory = httpClientFactory;
            _context = context;
        }

        // GET: api/categories
        [HttpGet]
        [Authorize(Policy = "Permission:shops.view")]
        public async Task<IActionResult> GetCategories()
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                using var response = await client.GetAsync(
                    "internal/admin/categories");

                return await ForwardResponse(response);
            }
            catch (HttpRequestException)
            {
                return MainApiUnavailable();
            }
        }

        // POST: api/categories
        [HttpPost]
        [Authorize(Policy = "Permission:shops.manage")]
        public async Task<IActionResult> CreateCategory(
            [FromBody] CategoryRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Name) ||
                string.IsNullOrWhiteSpace(request.CategoryType))
            {
                return BadRequest(new
                {
                    message = "Category name and category type are required."
                });
            }

            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                using var response = await client.PostAsJsonAsync(
                    "internal/admin/categories",
                    request);

                var responseBody =
                    await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    return CreateContentResult(response, responseBody);
                }

                // Main API returns categoryId
                string? categoryId = GetJsonProperty(
                    responseBody,
                    "categoryId");

                await SaveAuditLog(
                    "Create",
                    categoryId,
                    $"Created category: {request.Name.Trim()} ({request.CategoryType.Trim()})");

                return CreateContentResult(response, responseBody);
            }
            catch (HttpRequestException)
            {
                return MainApiUnavailable();
            }
        }

        // PUT: api/categories/5
        [HttpPut("{id:int}")]
        [Authorize(Policy = "Permission:shops.manage")]
        public async Task<IActionResult> UpdateCategory(
            int id,
            [FromBody] CategoryRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Name) ||
                string.IsNullOrWhiteSpace(request.CategoryType))
            {
                return BadRequest(new
                {
                    message = "Category name and category type are required."
                });
            }

            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                using var response = await client.PutAsJsonAsync(
                    $"internal/admin/categories/{id}",
                    request);

                var responseBody =
                    await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    return CreateContentResult(response, responseBody);
                }

                await SaveAuditLog(
                    "Update",
                    id.ToString(),
                    $"Updated category: {request.Name.Trim()} ({request.CategoryType.Trim()})");

                return CreateContentResult(response, responseBody);
            }
            catch (HttpRequestException)
            {
                return MainApiUnavailable();
            }
        }

        // DELETE: api/categories/5
        [HttpDelete("{id:int}")]
        [Authorize(Policy = "Permission:shops.manage")]
        public async Task<IActionResult> DeleteCategory(int id)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                using var response = await client.DeleteAsync(
                    $"internal/admin/categories/{id}");

                var responseBody =
                    await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    return CreateContentResult(response, responseBody);
                }

                string? categoryName = GetJsonProperty(
                    responseBody,
                    "categoryName");

                await SaveAuditLog(
                    "Delete",
                    id.ToString(),
                    $"Soft deleted category: {categoryName ?? id.ToString()}");

                return CreateContentResult(response, responseBody);
            }
            catch (HttpRequestException)
            {
                return MainApiUnavailable();
            }
        }

        // SAVE AUDIT LOG IN ADMIN PANEL DATABASE
        private async Task SaveAuditLog(
            string action,
            string? entityId,
            string details)
        {
            string? adminUserId =
                User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? User.FindFirstValue("sub");

            var auditLog = new AdminAuditLog
            {
                AdminUserId = adminUserId,
                Action = action,
                EntityType = "Category",
                EntityId = entityId,
                Details = details,
                IpAddress = HttpContext.Connection.RemoteIpAddress?
                    .ToString(),
                CreatedAt = DateTime.UtcNow
            };

            _context.AdminAuditLogs.Add(auditLog);

            await _context.SaveChangesAsync();
        }

        // FORWARD MAIN API RESPONSE TO REACT FRONTEND
        private static async Task<IActionResult> ForwardResponse(
            HttpResponseMessage response)
        {
            var responseBody =
                await response.Content.ReadAsStringAsync();

            return CreateContentResult(response, responseBody);
        }

        private static ContentResult CreateContentResult(
            HttpResponseMessage response,
            string responseBody)
        {
            return new ContentResult
            {
                StatusCode = (int)response.StatusCode,
                Content = responseBody,
                ContentType = response.Content.Headers.ContentType?
                    .ToString() ?? "application/json"
            };
        }

        // READ JSON PROPERTY
        private static string? GetJsonProperty(
            string json,
            string propertyName)
        {
            try
            {
                using var document = JsonDocument.Parse(json);

                if (document.RootElement.TryGetProperty(
                    propertyName,
                    out var property))
                {
                    return property.ToString();
                }
            }
            catch (JsonException)
            {
                // Ignore invalid JSON response
            }

            return null;
        }

        // MAIN API CONNECTION ERROR
        private IActionResult MainApiUnavailable()
        {
            return StatusCode(502, new
            {
                message = "Could not connect to Main API."
            });
        }
    }

    // CATEGORY REQUEST DTO
    public class CategoryRequest
    {
        public string Name { get; set; } = string.Empty;

        public string CategoryType { get; set; } = string.Empty;
    }
}
