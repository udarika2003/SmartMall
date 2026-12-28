

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.Admin.API.Data;
using SmartMall.Admin.API.DTOs.Entertainment;
using SmartMall.Admin.API.Models;
using SmartMall.Admin.API.Services;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;

namespace SmartMall.Admin.API.Controllers
{
    public class EntertainmentImageUploadRequest
    {
        public IFormFile? File { get; set; }
    }

    [ApiController]
    [Route("api/entertainment")]
    public class EntertainmentController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly SupabaseStorageService _storageService;
        private readonly AdminDbContext _adminContext;

        public EntertainmentController(
            IHttpClientFactory httpClientFactory,
            SupabaseStorageService storageService,
            AdminDbContext adminContext)
        {
            _httpClientFactory = httpClientFactory;
            _storageService = storageService;
            _adminContext = adminContext;
        }

        // GET: api/entertainment
        [HttpGet]
        [Authorize(Policy = "Permission:entertainment.view")]
        public async Task<IActionResult> GetAllEntertainment()
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.GetAsync(
                    "internal/admin/entertainment");

                var responseBody =
                    await response.Content.ReadAsStringAsync();

                return new ContentResult
                {
                    StatusCode = (int)response.StatusCode,
                    Content = responseBody,
                    ContentType =
                        response.Content.Headers.ContentType?.ToString()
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

        // POST: api/entertainment
        [HttpPost]
        [Authorize(Policy = "Permission:entertainment.manage")]
        public async Task<IActionResult> CreateEntertainment(
            [FromBody] CreateEntertainmentRequestDto entertainmentDto)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.PostAsJsonAsync(
                    "internal/admin/entertainment",
                    entertainmentDto);

                var responseBody =
                    await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    return new ContentResult
                    {
                        StatusCode = (int)response.StatusCode,
                        Content = responseBody,
                        ContentType =
                            response.Content.Headers.ContentType?.ToString()
                            ?? "application/json"
                    };
                }

                var entityId = GetEntityIdFromResponse(responseBody);

                await SaveAuditLog(
                    "EntertainmentCreated",
                    "Entertainment",
                    entityId,
                    JsonSerializer.Serialize(entertainmentDto));

                return new ContentResult
                {
                    StatusCode = (int)response.StatusCode,
                    Content = responseBody,
                    ContentType =
                        response.Content.Headers.ContentType?.ToString()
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
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message =
                        "Entertainment was processed, but the audit log could not be saved."
                });
            }
        }

        // PUT: api/entertainment/{id}
        [HttpPut("{id:int}")]
        [Authorize(Policy = "Permission:entertainment.manage")]
        public async Task<IActionResult> UpdateEntertainment(
            int id,
            [FromBody] CreateEntertainmentRequestDto entertainmentDto)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // STEP 1: Get existing Entertainment image URL
                var getResponse = await client.GetAsync(
                    "internal/admin/entertainment");

                if (!getResponse.IsSuccessStatusCode)
                {
                    return StatusCode(
                        (int)getResponse.StatusCode,
                        new
                        {
                            message =
                                "Could not retrieve existing Entertainment details."
                        });
                }

                var entertainmentJson =
                    await getResponse.Content.ReadAsStringAsync();

                string? oldImageUrl = null;

                using (var document =
                    JsonDocument.Parse(entertainmentJson))
                {
                    foreach (var item in
                        document.RootElement.EnumerateArray())
                    {
                        if (item.TryGetProperty(
                            "id", out var itemId) &&
                            itemId.GetInt32() == id)
                        {
                            if (item.TryGetProperty(
                                "imageUrl", out var imageElement))
                            {
                                oldImageUrl = imageElement.GetString();
                            }

                            break;
                        }
                    }
                }

                // STEP 2: Update Entertainment in Main API
                var response = await client.PutAsJsonAsync(
                    $"internal/admin/entertainment/{id}",
                    entertainmentDto);

                var responseBody =
                    await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    return new ContentResult
                    {
                        StatusCode = (int)response.StatusCode,
                        Content = responseBody,
                        ContentType =
                            response.Content.Headers.ContentType?.ToString()
                            ?? "application/json"
                    };
                }

                // STEP 3: Save Audit Log
                await SaveAuditLog(
                    "EntertainmentUpdated",
                    "Entertainment",
                    id.ToString(),
                    JsonSerializer.Serialize(entertainmentDto));

                // STEP 4: Delete old image only if URL changed
                if (!string.IsNullOrWhiteSpace(oldImageUrl) &&
                    !string.Equals(
                        oldImageUrl,
                        entertainmentDto.ImageUrl,
                        StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        await _storageService.DeleteEntertainmentImageAsync(
                            oldImageUrl,
                            HttpContext.RequestAborted);
                    }
                    catch (HttpRequestException)
                    {
                        return Ok(new
                        {
                            success = true,
                            message =
                                "Entertainment updated successfully, but the old image could not be deleted from storage."
                        });
                    }
                }

                return new ContentResult
                {
                    StatusCode = (int)response.StatusCode,
                    Content = responseBody,
                    ContentType =
                        response.Content.Headers.ContentType?.ToString()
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
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message =
                        "Entertainment was processed, but the audit log could not be saved."
                });
            }
        }

        // DELETE: api/entertainment/{id}
        [HttpDelete("{id:int}")]
        [Authorize(Policy = "Permission:entertainment.manage")]
        public async Task<IActionResult> DeleteEntertainment(int id)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // Get logged-in admin details from JWT claims
                var deletionRequest = new
                {
                    DeletedByUserId =
                        User.FindFirstValue(ClaimTypes.NameIdentifier)
                        ?? User.FindFirstValue("sub")
                        ?? "Unknown",

                    DeletedByName =
                        User.FindFirstValue(ClaimTypes.Name)
                        ?? User.FindFirstValue("name")
                        ?? "Unknown",

                    DeletedByEmail =
                        User.FindFirstValue(ClaimTypes.Email)
                        ?? User.FindFirstValue("email")
                        ?? "Unknown"
                };

                // Send DELETE request with JSON body
                using var request = new HttpRequestMessage(
                    HttpMethod.Delete,
                    $"internal/admin/entertainment/{id}");

                request.Content = JsonContent.Create(deletionRequest);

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
                        ContentType =
                            deleteResponse.Content.Headers.ContentType?.ToString()
                            ?? "application/json"
                    };
                }

                // Save Audit Log
                await SaveAuditLog(
                    "EntertainmentDeleted",
                    "Entertainment",
                    id.ToString(),
                    $"Entertainment with ID {id} was deleted.");

                return new ContentResult
                {
                    StatusCode = (int)deleteResponse.StatusCode,
                    Content = responseBody,
                    ContentType =
                        deleteResponse.Content.Headers.ContentType?.ToString()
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
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message =
                        "Entertainment was processed, but the audit log could not be saved."
                });
            }
        }

        // POST: api/entertainment/upload-image
        [HttpPost("upload-image")]
        [Authorize(Policy = "Permission:entertainment.manage")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadEntertainmentImage(
            [FromForm] EntertainmentImageUploadRequest request)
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
                    message =
                        "Only JPG, PNG and WEBP images are allowed."
                });
            }

            try
            {
                var imageUrl =
                    await _storageService.UploadEntertainmentImageAsync(
                        file,
                        HttpContext.RequestAborted);

                return Ok(new
                {
                    message =
                        "Entertainment image uploaded successfully.",
                    imageUrl
                });
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message =
                        "Could not upload image to Supabase Storage."
                });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message =
                        "An error occurred while uploading the image."
                });
            }
        }

        // Save Audit Log
        private async Task SaveAuditLog(
            string action,
            string entityType,
            string? entityId,
            string details)
        {
            var auditLog = new AdminAuditLog
            {
                AdminUserId =
                    User.FindFirstValue(ClaimTypes.NameIdentifier)
                    ?? User.FindFirstValue("sub"),

                Action = action,
                EntityType = entityType,
                EntityId = entityId,
                Details = details,

                IpAddress = HttpContext.Connection.RemoteIpAddress?
                    .ToString(),

                CreatedAt = DateTime.UtcNow
            };

            _adminContext.AdminAuditLogs.Add(auditLog);

            await _adminContext.SaveChangesAsync();
        }

        // Extract Entity ID from Main API response
        private static string? GetEntityIdFromResponse(
            string responseBody)
        {
            try
            {
                using var document = JsonDocument.Parse(responseBody);

                if (document.RootElement.ValueKind ==
                    JsonValueKind.Object &&
                    document.RootElement.TryGetProperty(
                        "id", out var idElement))
                {
                    return idElement.ToString();
                }
            }
            catch (JsonException)
            {
                // Response does not contain valid JSON.
            }

            return null;
        }
    }
}
