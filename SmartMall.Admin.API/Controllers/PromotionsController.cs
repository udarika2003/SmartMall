
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.Admin.API.Data;
using SmartMall.Admin.API.DTOs.Promotions;
using SmartMall.Admin.API.Models;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;

namespace SmartMall.Admin.API.Controllers
{
    [ApiController]
    [Route("api/promotions")]
    public class PromotionsController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly AdminDbContext _adminContext;

        public PromotionsController(
            IHttpClientFactory httpClientFactory,
            AdminDbContext adminContext)
        {
            _httpClientFactory = httpClientFactory;
            _adminContext = adminContext;
        }

        // ==========================================
        // GET ALL PROMOTIONS
        // GET: api/promotions
        // ==========================================

        [HttpGet]
        [Authorize(Policy = "Permission:promotions.view")]
        public async Task<IActionResult> GetAllPromotions()
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.GetAsync(
                    "internal/admin/promotions",
                    HttpContext.RequestAborted);

                var responseBody =
                    await response.Content.ReadAsStringAsync(
                        HttpContext.RequestAborted);

                return new ContentResult
                {
                    StatusCode = (int)response.StatusCode,
                    Content = responseBody,
                    ContentType = response.Content.Headers.ContentType?.ToString()
                        ?? "application/json"
                };
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Could not connect to Main API."
                });
            }
        }

        // ==========================================
        // GET PROMOTION HISTORY
        // GET: api/promotions/history
        // ==========================================

        [HttpGet("history")]
        [Authorize(Policy = "Permission:promotions.view")]
        public async Task<IActionResult> GetPromotionHistory()
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.GetAsync(
                    "internal/admin/promotions/history",
                    HttpContext.RequestAborted);

                var responseBody =
                    await response.Content.ReadAsStringAsync(
                        HttpContext.RequestAborted);

                return new ContentResult
                {
                    StatusCode = (int)response.StatusCode,
                    Content = responseBody,
                    ContentType = response.Content.Headers.ContentType?.ToString()
                        ?? "application/json"
                };
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Could not connect to Main API."
                });
            }
        }

        // ==========================================
        // CREATE PROMOTION
        // POST: api/promotions
        // ==========================================

        [HttpPost]
        [Authorize(Policy = "Permission:promotions.manage")]
        public async Task<IActionResult> CreatePromotion(
            [FromBody] AdminPromotionRequestDto promotionDto)
        {
            if (promotionDto == null)
            {
                return BadRequest(new
                {
                    message = "Invalid promotion data."
                });
            }

            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.PostAsJsonAsync(
                    "internal/admin/promotions",
                    promotionDto,
                    HttpContext.RequestAborted);

                var responseBody =
                    await response.Content.ReadAsStringAsync(
                        HttpContext.RequestAborted);

                if (!response.IsSuccessStatusCode)
                {
                    return new ContentResult
                    {
                        StatusCode = (int)response.StatusCode,
                        Content = responseBody,
                        ContentType = response.Content.Headers.ContentType?.ToString()
                            ?? "application/json"
                    };
                }

                // Save audit log after successful creation.
                try
                {
                    var entityId =
                        GetEntityIdFromResponse(responseBody);

                    await SaveAuditLog(
                        "PromotionCreated",
                        entityId,
                        $"Promotion created. Details: {JsonSerializer.Serialize(promotionDto)}");
                }
                catch (Exception)
                {
                    return StatusCode(500, new
                    {
                        message = "Promotion was created, but its audit log could not be saved."
                    });
                }

                return new ContentResult
                {
                    StatusCode = (int)response.StatusCode,
                    Content = responseBody,
                    ContentType = response.Content.Headers.ContentType?.ToString()
                        ?? "application/json"
                };
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Could not connect to Main API."
                });
            }
        }

        // ==========================================
        // UPDATE PROMOTION
        // PUT: api/promotions/{id}
        // ==========================================

        [HttpPut("{id:int}")]
        [Authorize(Policy = "Permission:promotions.manage")]
        public async Task<IActionResult> UpdatePromotion(
            int id,
            [FromBody] AdminPromotionRequestDto promotionDto)
        {
            if (promotionDto == null)
            {
                return BadRequest(new
                {
                    message = "Invalid promotion data."
                });
            }

            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.PutAsJsonAsync(
                    $"internal/admin/promotions/{id}",
                    promotionDto,
                    HttpContext.RequestAborted);

                var responseBody =
                    await response.Content.ReadAsStringAsync(
                        HttpContext.RequestAborted);

                if (!response.IsSuccessStatusCode)
                {
                    return new ContentResult
                    {
                        StatusCode = (int)response.StatusCode,
                        Content = responseBody,
                        ContentType = response.Content.Headers.ContentType?.ToString()
                            ?? "application/json"
                    };
                }

                // Save audit log after successful update.
                try
                {
                    await SaveAuditLog(
                        "PromotionUpdated",
                        id.ToString(),
                        $"Promotion ID {id} updated. Details: {JsonSerializer.Serialize(promotionDto)}");
                }
                catch (Exception)
                {
                    return StatusCode(500, new
                    {
                        message = "Promotion was updated, but its audit log could not be saved."
                    });
                }

                return new ContentResult
                {
                    StatusCode = (int)response.StatusCode,
                    Content = responseBody,
                    ContentType = response.Content.Headers.ContentType?.ToString()
                        ?? "application/json"
                };
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Could not connect to Main API."
                });
            }
        }

        // ==========================================
        // DELETE PROMOTION
        // DELETE: api/promotions/{id}
        // Soft delete through Main API.
        // ==========================================

        [HttpDelete("{id:int}")]
        [Authorize(Policy = "Permission:promotions.manage")]
        public async Task<IActionResult> DeletePromotion(int id)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // Get authenticated admin details from JWT.
                var userId =
                    User.FindFirstValue(ClaimTypes.NameIdentifier)
                    ?? User.FindFirstValue("sub");

                var userName =
                    User.FindFirstValue(ClaimTypes.Name)
                    ?? User.FindFirstValue("name");

                var userEmail =
                    User.FindFirstValue(ClaimTypes.Email)
                    ?? User.FindFirstValue("email");

                if (string.IsNullOrWhiteSpace(userId) ||
                    string.IsNullOrWhiteSpace(userName) ||
                    string.IsNullOrWhiteSpace(userEmail))
                {
                    return Unauthorized(new
                    {
                        message = "Could not identify the logged-in user."
                    });
                }

                // Main API expects AdminPromotionDeletionRequestDto fields.
                var deletionRequest = new
                {
                    DeletedByUserId = userId,
                    DeletedByName = userName,
                    DeletedByEmail = userEmail,
                    DeletionReason = "Promotion deleted by administrator."
                };

                using var request = new HttpRequestMessage(
                    HttpMethod.Delete,
                    $"internal/admin/promotions/{id}")
                {
                    Content = JsonContent.Create(deletionRequest)
                };

                var response = await client.SendAsync(
                    request,
                    HttpContext.RequestAborted);

                var responseBody =
                    await response.Content.ReadAsStringAsync(
                        HttpContext.RequestAborted);

                if (!response.IsSuccessStatusCode)
                {
                    return new ContentResult
                    {
                        StatusCode = (int)response.StatusCode,
                        Content = responseBody,
                        ContentType = response.Content.Headers.ContentType?.ToString()
                            ?? "application/json"
                    };
                }

                // Save audit log after successful deletion.
                try
                {
                    await SaveAuditLog(
                        "PromotionDeleted",
                        id.ToString(),
                        $"Promotion with ID {id} was deleted.");
                }
                catch (Exception)
                {
                    return StatusCode(500, new
                    {
                        message = "Promotion was deleted, but its audit log could not be saved."
                    });
                }

                // Do not delete the linked business image.
                return new ContentResult
                {
                    StatusCode = (int)response.StatusCode,
                    Content = responseBody,
                    ContentType = response.Content.Headers.ContentType?.ToString()
                        ?? "application/json"
                };
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Could not connect to Main API."
                });
            }
        }

        // ==========================================
        // SAVE AUDIT LOG
        // ==========================================

        private async Task SaveAuditLog(
            string action,
            string? entityId,
            string details)
        {
            var auditLog = new AdminAuditLog
            {
                AdminUserId =
                    User.FindFirstValue(ClaimTypes.NameIdentifier)
                    ?? User.FindFirstValue("sub"),

                Action = action,
                EntityType = "Promotion",
                EntityId = entityId,
                Details = details,

                IpAddress =
                    HttpContext.Connection.RemoteIpAddress?.ToString(),

                CreatedAt = DateTime.UtcNow
            };

            _adminContext.AdminAuditLogs.Add(auditLog);

            await _adminContext.SaveChangesAsync(
                HttpContext.RequestAborted);
        }

        // ==========================================
        // GET CREATED ENTITY ID FROM RESPONSE
        // ==========================================

        private static string? GetEntityIdFromResponse(
            string responseBody)
        {
            try
            {
                using var document =
                    JsonDocument.Parse(responseBody);

                if (document.RootElement.ValueKind == JsonValueKind.Object &&
                    document.RootElement.TryGetProperty(
                        "id",
                        out var idElement))
                {
                    return idElement.ToString();
                }
            }
            catch (JsonException)
            {
                // Response did not contain valid JSON.
            }

            return null;
        }
    }
}
