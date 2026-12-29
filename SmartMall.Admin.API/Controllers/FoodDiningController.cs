
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.Admin.API.Data;
using SmartMall.Admin.API.DTOs.FoodDining;
using SmartMall.Admin.API.Models;
using SmartMall.Admin.API.Services;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;

namespace SmartMall.Admin.API.Controllers
{
    public class FoodDiningImageUploadRequest
    {
        public IFormFile? File { get; set; }
    }

    [ApiController]
    [Route("api/food-dining")]
    public class FoodDiningController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly SupabaseStorageService _storageService;
        private readonly AdminDbContext _adminContext;

        public FoodDiningController(
            IHttpClientFactory httpClientFactory,
            SupabaseStorageService storageService,
            AdminDbContext adminContext)
        {
            _httpClientFactory = httpClientFactory;
            _storageService = storageService;
            _adminContext = adminContext;
        }

        // GET: api/food-dining
        [HttpGet]
        [Authorize(Policy = "Permission:dining.view")]
        public async Task<IActionResult> GetAllFoodDining()
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.GetAsync(
                    "internal/admin/food-dining");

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

        // POST: api/food-dining
        [HttpPost]
        [Authorize(Policy = "Permission:dining.manage")]
        public async Task<IActionResult> CreateFoodDining(
            [FromBody] CreateFoodDiningRequestDto foodDiningDto)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.PostAsJsonAsync(
                    "internal/admin/food-dining",
                    foodDiningDto);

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

                // Save audit log after successful creation.
                try
                {
                    var entityId = GetEntityIdFromResponse(responseBody);

                    await SaveAuditLog(
                        "FoodDiningCreated",
                        entityId,
                        $"Food & Dining item created. Details: {JsonSerializer.Serialize(foodDiningDto)}");
                }
                catch (Exception)
                {
                    return StatusCode(500, new
                    {
                        message = "Food & Dining item was created, but its audit log could not be saved."
                    });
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
        }

        // PUT: api/food-dining/{id}
        [HttpPut("{id:int}")]
        [Authorize(Policy = "Permission:dining.manage")]
        public async Task<IActionResult> UpdateFoodDining(
            int id,
            [FromBody] CreateFoodDiningRequestDto foodDiningDto)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // STEP 1: Get existing Food Dining image URL
                var getResponse = await client.GetAsync(
                    "internal/admin/food-dining");

                if (!getResponse.IsSuccessStatusCode)
                {
                    return StatusCode(
                        (int)getResponse.StatusCode,
                        new
                        {
                            message =
                                "Could not retrieve existing Food Dining details."
                        });
                }

                var foodDiningJson =
                    await getResponse.Content.ReadAsStringAsync();

                string? oldImageUrl = null;

                using (var document =
                    JsonDocument.Parse(foodDiningJson))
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

                // STEP 2: Update Food Dining in Main API
                var response = await client.PutAsJsonAsync(
                    $"internal/admin/food-dining/{id}",
                    foodDiningDto);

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

                // STEP 3: Save audit log after successful update
                try
                {
                    await SaveAuditLog(
                        "FoodDiningUpdated",
                        id.ToString(),
                        $"Food & Dining item with ID {id} updated. Details: {JsonSerializer.Serialize(foodDiningDto)}");
                }
                catch (Exception)
                {
                    return StatusCode(500, new
                    {
                        message = "Food & Dining item was updated, but its audit log could not be saved."
                    });
                }

                // STEP 4: Delete old image only if image URL changed
                if (!string.IsNullOrWhiteSpace(oldImageUrl) &&
                    !string.Equals(
                        oldImageUrl,
                        foodDiningDto.ImageUrl,
                        StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        await _storageService.DeleteFoodDiningImageAsync(
                            oldImageUrl,
                            HttpContext.RequestAborted);
                    }
                    catch (HttpRequestException)
                    {
                        return Ok(new
                        {
                            success = true,
                            message =
                                "Food Dining updated successfully, but the old image could not be deleted from storage."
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
        }

        // DELETE: api/food-dining/{id}
        [HttpDelete("{id:int}")]
        [Authorize(Policy = "Permission:dining.manage")]
        public async Task<IActionResult> DeleteFoodDining(int id)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // Get logged-in admin details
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
                    $"internal/admin/food-dining/{id}");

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

                // Save audit log after successful deletion.
                try
                {
                    await SaveAuditLog(
                        "FoodDiningDeleted",
                        id.ToString(),
                        $"Food & Dining item with ID {id} was deleted.");
                }
                catch (Exception)
                {
                    return StatusCode(500, new
                    {
                        message = "Food & Dining item was deleted, but its audit log could not be saved."
                    });
                }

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
                EntityType = "Food & Dining",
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

        // POST: api/food-dining/upload-image
        [HttpPost("upload-image")]
        [Authorize(Policy = "Permission:dining.manage")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadFoodDiningImage(
            [FromForm] FoodDiningImageUploadRequest request)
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
                    await _storageService.UploadFoodDiningImageAsync(
                        file,
                        HttpContext.RequestAborted);

                return Ok(new
                {
                    message =
                        "Food Dining image uploaded successfully.",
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
    }
}
