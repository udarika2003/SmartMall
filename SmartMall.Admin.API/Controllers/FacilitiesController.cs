
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartMall.Admin.API.Data;
using SmartMall.Admin.API.DTOs.Facilities;
using SmartMall.Admin.API.Models;
using SmartMall.Admin.API.Services;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;

namespace SmartMall.Admin.API.Controllers
{
    public class FacilityImageUploadRequest
    {
        public IFormFile? File { get; set; }
    }

    [ApiController]
    [Route("api/facilities")]
    public class FacilitiesController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly AdminDbContext _adminContext;
        private readonly SupabaseStorageService _storageService;

        public FacilitiesController(
            IHttpClientFactory httpClientFactory,
            AdminDbContext adminContext,
            SupabaseStorageService storageService)
        {
            _httpClientFactory = httpClientFactory;
            _adminContext = adminContext;
            _storageService = storageService;
        }

        // ============================================
        // GET: api/facilities
        // ============================================

        [HttpGet]
        [Authorize(Policy = "Permission:facilities.view")]
        public async Task<IActionResult> GetAllFacilities()
        {
            return await ForwardGet(
                "internal/admin/facilities");
        }

        // ============================================
        // GET: api/facilities/floors
        // ============================================

        [HttpGet("floors")]
        [Authorize(Policy = "Permission:facilities.view")]
        public async Task<IActionResult> GetFloors()
        {
            return await ForwardGet(
                "internal/admin/facilities/floors");
        }

        // ============================================
        // GET: api/facilities/map-nodes
        // ============================================

        [HttpGet("map-nodes")]
        [Authorize(Policy = "Permission:facilities.view")]
        public async Task<IActionResult> GetMapNodes()
        {
            return await ForwardGet(
                "internal/admin/facilities/map-nodes");
        }

        // ============================================
        // POST: api/facilities
        // ============================================

        [HttpPost]
        [Authorize(Policy = "Permission:facilities.manage")]
        public async Task<IActionResult> CreateFacility(
            [FromBody] CreateFacilityRequestDto facilityDto)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.PostAsJsonAsync(
                    "internal/admin/facilities",
                    facilityDto,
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
                        ContentType =
                            response.Content.Headers.ContentType?.ToString()
                            ?? "application/json"
                    };
                }

                var entityId = GetEntityIdFromResponse(responseBody);

                await SaveAuditLog(
                    "FacilityCreated",
                    "Facility",
                    entityId,
                    JsonSerializer.Serialize(facilityDto));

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
                        "Facility was processed, but the audit log could not be saved."
                });
            }
        }

        // ============================================
        // PUT: api/facilities/{id}
        // ============================================

        [HttpPut("{id:int}")]
        [Authorize(Policy = "Permission:facilities.manage")]
        public async Task<IActionResult> UpdateFacility(
            int id,
            [FromBody] CreateFacilityRequestDto facilityDto)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // STEP 1: Get existing Facility image URL

                var getResponse = await client.GetAsync(
                    "internal/admin/facilities",
                    HttpContext.RequestAborted);

                if (!getResponse.IsSuccessStatusCode)
                {
                    return StatusCode(
                        (int)getResponse.StatusCode,
                        new
                        {
                            message =
                                "Could not retrieve existing Facility details."
                        });
                }

                var facilitiesJson =
                    await getResponse.Content.ReadAsStringAsync(
                        HttpContext.RequestAborted);

                string? oldImageUrl = null;

                using (var document =
                    JsonDocument.Parse(facilitiesJson))
                {
                    if (document.RootElement.ValueKind ==
                        JsonValueKind.Array)
                    {
                        foreach (var item in
                            document.RootElement.EnumerateArray())
                        {
                            if (item.TryGetProperty(
                                "id", out var itemId) &&
                                itemId.GetInt32() == id)
                            {
                                if (item.TryGetProperty(
                                    "iconUrl", out var imageElement))
                                {
                                    oldImageUrl = imageElement.GetString();
                                }

                                break;
                            }
                        }
                    }
                }

                // STEP 2: Update Facility in Main API

                var response = await client.PutAsJsonAsync(
                    $"internal/admin/facilities/{id}",
                    facilityDto,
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
                        ContentType =
                            response.Content.Headers.ContentType?.ToString()
                            ?? "application/json"
                    };
                }

                // STEP 3: Save Audit Log

                await SaveAuditLog(
                    "FacilityUpdated",
                    "Facility",
                    id.ToString(),
                    JsonSerializer.Serialize(facilityDto));

                // STEP 4: Delete old image only if URL changed

                if (!string.IsNullOrWhiteSpace(oldImageUrl) &&
                    !string.Equals(
                        oldImageUrl,
                        facilityDto.IconUrl,
                        StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        await _storageService.DeleteFacilityImageAsync(
                            oldImageUrl,
                            HttpContext.RequestAborted);
                    }
                    catch (HttpRequestException)
                    {
                        return Ok(new
                        {
                            success = true,
                            message =
                                "Facility updated successfully, but the old image could not be deleted from storage."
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
                        "Facility was processed, but the audit log could not be saved."
                });
            }
        }

        // ============================================
        // DELETE: api/facilities/{id}
        // ============================================

        [HttpDelete("{id:int}")]
        [Authorize(Policy = "Permission:facilities.manage")]
        public async Task<IActionResult> DeleteFacility(int id)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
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

                using var request = new HttpRequestMessage(
                    HttpMethod.Delete,
                    $"internal/admin/facilities/{id}");

                request.Content = JsonContent.Create(deletionRequest);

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
                        ContentType =
                            response.Content.Headers.ContentType?.ToString()
                            ?? "application/json"
                    };
                }

                await SaveAuditLog(
                    "FacilityDeleted",
                    "Facility",
                    id.ToString(),
                    $"Facility with ID {id} was deleted.");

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
                        "Facility was processed, but the audit log could not be saved."
                });
            }
        }

        // ============================================
        // POST: api/facilities/upload-image
        // ============================================

        [HttpPost("upload-image")]
        [Authorize(Policy = "Permission:facilities.manage")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadFacilityImage(
            [FromForm] FacilityImageUploadRequest request)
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
                    await _storageService.UploadFacilityImageAsync(
                        file,
                        HttpContext.RequestAborted);

                return Ok(new
                {
                    message =
                        "Facility image uploaded successfully.",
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

        // ============================================
        // FORWARD GET REQUEST
        // ============================================

        private async Task<IActionResult> ForwardGet(string url)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.GetAsync(
                    url,
                    HttpContext.RequestAborted);

                var responseBody =
                    await response.Content.ReadAsStringAsync(
                        HttpContext.RequestAborted);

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

        // ============================================
        // SAVE AUDIT LOG
        // ============================================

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

                IpAddress =
                    HttpContext.Connection.RemoteIpAddress?.ToString(),

                CreatedAt = DateTime.UtcNow
            };

            _adminContext.AdminAuditLogs.Add(auditLog);

            await _adminContext.SaveChangesAsync();
        }

        // ============================================
        // EXTRACT ENTITY ID FROM RESPONSE
        // ============================================

        private static string? GetEntityIdFromResponse(
            string responseBody)
        {
            try
            {
                using var document =
                    JsonDocument.Parse(responseBody);

                if (document.RootElement.ValueKind ==
                    JsonValueKind.Object)
                {
                    if (document.RootElement.TryGetProperty(
                        "id", out var idElement))
                    {
                        return idElement.ToString();
                    }

                    if (document.RootElement.TryGetProperty(
                        "facilityId", out var facilityIdElement))
                    {
                        return facilityIdElement.ToString();
                    }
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
