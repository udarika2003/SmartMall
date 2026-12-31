

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.Admin.API.Data;
using SmartMall.Admin.API.DTOs.Shops;
using SmartMall.Admin.API.Models;
using SmartMall.Admin.API.Services;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;

namespace SmartMall.Admin.API.Controllers
{
    public class ShopImageUploadRequest
    {
        public IFormFile? File { get; set; }
    }

    [ApiController]
    [Route("api/shops")]
    public class ShopsController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly SupabaseStorageService _storageService;
        private readonly AdminDbContext _adminContext;

        public ShopsController(
            IHttpClientFactory httpClientFactory,
            SupabaseStorageService storageService,
            AdminDbContext adminContext)
        {
            _httpClientFactory = httpClientFactory;
            _storageService = storageService;
            _adminContext = adminContext;
        }

        // GET: api/shops
        [HttpGet]
        [Authorize(Policy = "Permission:shops.view")]
        public async Task<IActionResult> GetAllShops()
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.GetAsync(
                    "internal/admin/shops");

                var responseBody =
                    await response.Content.ReadAsStringAsync();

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

        // POST: api/shops
        [HttpPost]
        [Authorize(Policy = "Permission:shops.manage")]
        public async Task<IActionResult> CreateShop(
            [FromBody] CreateShopRequestDto shopDto)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.PostAsJsonAsync(
                    "internal/admin/shops",
                    shopDto);

                var responseBody =
                    await response.Content.ReadAsStringAsync();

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
                    var entityId = GetEntityIdFromResponse(responseBody);

                    await SaveAuditLog(
                        "ShopCreated",
                        entityId,
                        $"Shop created. Details: {JsonSerializer.Serialize(shopDto)}");
                }
                catch (Exception)
                {
                    return StatusCode(500, new
                    {
                        message = "Shop was created, but its audit log could not be saved."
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

        // PUT: api/shops/{id}
        [HttpPut("{id:int}")]
        [Authorize(Policy = "Permission:shops.manage")]
        public async Task<IActionResult> UpdateShop(
            int id,
            [FromBody] CreateShopRequestDto shopDto)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // STEP 1: Get existing shop image URL.
                var getResponse = await client.GetAsync(
                    "internal/admin/shops");

                if (!getResponse.IsSuccessStatusCode)
                {
                    return StatusCode(
                        (int)getResponse.StatusCode,
                        new
                        {
                            message = "Could not retrieve existing shop details."
                        });
                }

                var shopsJson =
                    await getResponse.Content.ReadAsStringAsync();

                string? oldImageUrl = null;

                using (var document = JsonDocument.Parse(shopsJson))
                {
                    if (document.RootElement.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var shop in document.RootElement.EnumerateArray())
                        {
                            if (shop.TryGetProperty("id", out var shopId) &&
                                shopId.TryGetInt32(out var existingId) &&
                                existingId == id)
                            {
                                if (shop.TryGetProperty(
                                    "imageUrl",
                                    out var imageElement))
                                {
                                    oldImageUrl = imageElement.GetString();
                                }

                                break;
                            }
                        }
                    }
                }

                // STEP 2: Update shop in Main API.
                var response = await client.PutAsJsonAsync(
                    $"internal/admin/shops/{id}",
                    shopDto);

                var responseBody =
                    await response.Content.ReadAsStringAsync();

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

                // STEP 3: Save audit log after successful update.
                try
                {
                    await SaveAuditLog(
                        "ShopUpdated",
                        id.ToString(),
                        $"Shop ID {id} updated. Details: {JsonSerializer.Serialize(shopDto)}");
                }
                catch (Exception)
                {
                    return StatusCode(500, new
                    {
                        message = "Shop was updated, but its audit log could not be saved."
                    });
                }

                // STEP 4: Delete old image only if image URL changed.
                if (!string.IsNullOrWhiteSpace(oldImageUrl) &&
                    !string.Equals(
                        oldImageUrl,
                        shopDto.ImageUrl,
                        StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        await _storageService.DeleteShopImageAsync(
                            oldImageUrl,
                            HttpContext.RequestAborted);
                    }
                    catch (HttpRequestException)
                    {
                        return Ok(new
                        {
                            success = true,
                            message = "Shop updated successfully, but the old image could not be deleted from storage."
                        });
                    }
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
            catch (JsonException)
            {
                return StatusCode(502, new
                {
                    message = "Main API returned an invalid shops response."
                });
            }
        }

        // DELETE: api/shops/{id}
        [HttpDelete("{id:int}")]
        [Authorize(Policy = "Permission:shops.manage")]
        public async Task<IActionResult> DeleteShop(int id)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // STEP 1: Get authenticated admin details from JWT.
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

                // STEP 2: Send deletion request to Main API.
                var deletionRequest = new
                {
                    DeletedByUserId = userId,
                    DeletedByName = userName,
                    DeletedByEmail = userEmail
                };

                using var request = new HttpRequestMessage(
                    HttpMethod.Delete,
                    $"internal/admin/shops/{id}")
                {
                    Content = JsonContent.Create(deletionRequest)
                };

                var deleteResponse = await client.SendAsync(
                    request,
                    HttpContext.RequestAborted);

                var responseBody =
                    await deleteResponse.Content.ReadAsStringAsync();

                if (!deleteResponse.IsSuccessStatusCode)
                {
                    return new ContentResult
                    {
                        StatusCode = (int)deleteResponse.StatusCode,
                        Content = responseBody,
                        ContentType = deleteResponse.Content.Headers.ContentType?.ToString()
                            ?? "application/json"
                    };
                }

                // STEP 3: Save audit log after successful deletion.
                try
                {
                    await SaveAuditLog(
                        "ShopDeleted",
                        id.ToString(),
                        $"Shop with ID {id} was deleted.");
                }
                catch (Exception)
                {
                    return StatusCode(500, new
                    {
                        message = "Shop was deleted, but its audit log could not be saved."
                    });
                }

                // Keep the image because historical records may need it.
                return new ContentResult
                {
                    StatusCode = (int)deleteResponse.StatusCode,
                    Content = responseBody,
                    ContentType = deleteResponse.Content.Headers.ContentType?.ToString()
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

        // SAVE AUDIT LOG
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
                EntityType = "Shop",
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

        // GET CREATED ENTITY ID FROM MAIN API RESPONSE
        private static string? GetEntityIdFromResponse(string responseBody)
        {
            try
            {
                using var document = JsonDocument.Parse(responseBody);

                if (document.RootElement.ValueKind == JsonValueKind.Object &&
                    document.RootElement.TryGetProperty("id", out var idElement))
                {
                    return idElement.ToString();
                }
            }
            catch (JsonException)
            {
                // Response did not contain a readable JSON object.
            }

            return null;
        }

        // POST: api/shops/upload-image
        [HttpPost("upload-image")]
        [Authorize(Policy = "Permission:shops.manage")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadShopImage(
            [FromForm] ShopImageUploadRequest request)
        {
            var file = request.File;

            if (file == null || file.Length == 0)
            {
                return BadRequest(new
                {
                    message = "Please select an image."
                });
            }

            const long maxFileSize = 5 * 1024 * 1024;

            if (file.Length > maxFileSize)
            {
                return BadRequest(new
                {
                    message = "Image size cannot exceed 5 MB."
                });
            }

            var allowedContentTypes = new[]
            {
                "image/jpeg",
                "image/png",
                "image/webp"
            };

            if (!allowedContentTypes.Contains(
                file.ContentType.ToLowerInvariant()))
            {
                return BadRequest(new
                {
                    message = "Only JPG, PNG and WEBP images are allowed."
                });
            }

            try
            {
                var imageUrl = await _storageService.UploadShopImageAsync(
                    file,
                    HttpContext.RequestAborted);

                return Ok(new
                {
                    message = "Shop image uploaded successfully.",
                    imageUrl
                });
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Could not upload image to Supabase Storage."
                });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message = "An error occurred while uploading the image."
                });
            }
        }
    }
}
