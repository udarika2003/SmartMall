


using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace SmartMall.Admin.API.Services
{
    public class SupabaseStorageService
    {
        private readonly HttpClient _httpClient;
        private readonly string _supabaseUrl;
        private readonly string _secretKey;

        private const long MaxFileSize = 5 * 1024 * 1024;

        private static readonly string[] AllowedExtensions =
        {
            ".jpg",
            ".jpeg",
            ".png",
            ".webp"
        };

        public SupabaseStorageService(
            HttpClient httpClient,
            IConfiguration configuration)
        {
            _httpClient = httpClient;

            _supabaseUrl = configuration["Supabase:Url"]?.TrimEnd('/')
                ?? throw new InvalidOperationException(
                    "Supabase URL is missing.");

            _secretKey = configuration["Supabase:SecretKey"]
                ?? throw new InvalidOperationException(
                    "Supabase Secret Key is missing.");

            if (string.IsNullOrWhiteSpace(_secretKey))
            {
                throw new InvalidOperationException(
                    "Supabase Secret Key cannot be empty.");
            }

            _httpClient.BaseAddress = new Uri(_supabaseUrl + "/");
        }

        // ==========================================
        // UPLOAD SHOP IMAGE
        // ==========================================

        public Task<string> UploadShopImageAsync(
            IFormFile file,
            CancellationToken cancellationToken = default)
        {
            return UploadImageAsync(
                file,
                "shops",
                cancellationToken);
        }

        // ==========================================
        // UPLOAD FOOD DINING IMAGE
        // ==========================================

        public Task<string> UploadFoodDiningImageAsync(
            IFormFile file,
            CancellationToken cancellationToken = default)
        {
            return UploadImageAsync(
                file,
                "food-dining",
                cancellationToken);
        }

        // ==========================================
        // UPLOAD ENTERTAINMENT IMAGE
        // ==========================================

        public Task<string> UploadEntertainmentImageAsync(
            IFormFile file,
            CancellationToken cancellationToken = default)
        {
            return UploadImageAsync(
                file,
                "entertainment",
                cancellationToken);
        }

        // ==========================================
        // UPLOAD FACILITY IMAGE
        // ==========================================

        public Task<string> UploadFacilityImageAsync(
            IFormFile file,
            CancellationToken cancellationToken = default)
        {
            return UploadImageAsync(
                file,
                "facilities",
                cancellationToken);
        }

        // ==========================================
        // COMMON IMAGE UPLOAD METHOD
        // ==========================================

        private async Task<string> UploadImageAsync(
            IFormFile file,
            string folder,
            CancellationToken cancellationToken)
        {
            if (file == null || file.Length == 0)
            {
                throw new InvalidOperationException(
                    "Please select an image.");
            }

            if (file.Length > MaxFileSize)
            {
                throw new InvalidOperationException(
                    "Image size must not exceed 5MB.");
            }

            var extension = Path.GetExtension(file.FileName)
                .ToLowerInvariant();

            if (!AllowedExtensions.Contains(extension))
            {
                throw new InvalidOperationException(
                    "Invalid image extension. Allowed formats: JPG, JPEG, PNG and WEBP.");
            }

            var allowedContentTypes = new[]
            {
                "image/jpeg",
                "image/png",
                "image/webp"
            };

            if (!allowedContentTypes.Contains(
                file.ContentType,
                StringComparer.OrdinalIgnoreCase))
            {
                throw new InvalidOperationException(
                    "Invalid image content type.");
            }

            var fileName = $"{Guid.NewGuid()}{extension}";

            var storagePath =
                $"storage/v1/object/mall-images/{folder}/{fileName}";

            await using var fileStream = file.OpenReadStream();

            using var content = new StreamContent(fileStream);

            content.Headers.ContentType =
                new MediaTypeHeaderValue(file.ContentType);

            using var request = new HttpRequestMessage(
                HttpMethod.Post,
                storagePath);

            AddAuthenticationHeaders(request);

            request.Headers.Add("x-upsert", "true");
            request.Content = content;

            using var response = await _httpClient.SendAsync(
                request,
                cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync(
                    cancellationToken);

                throw new HttpRequestException(
                    $"Supabase upload failed: {error}");
            }

            // RETURN PUBLIC IMAGE URL
            return
                $"{_supabaseUrl}/storage/v1/object/public/mall-images/{folder}/{fileName}";
        }

        // ==========================================
        // DELETE SHOP IMAGE
        // ==========================================

        public Task DeleteShopImageAsync(
            string? imageUrl,
            CancellationToken cancellationToken = default)
        {
            return DeleteImageAsync(
                imageUrl,
                "shops",
                cancellationToken);
        }

        // ==========================================
        // DELETE FOOD DINING IMAGE
        // ==========================================

        public Task DeleteFoodDiningImageAsync(
            string? imageUrl,
            CancellationToken cancellationToken = default)
        {
            return DeleteImageAsync(
                imageUrl,
                "food-dining",
                cancellationToken);
        }

        // ==========================================
        // DELETE ENTERTAINMENT IMAGE
        // ==========================================

        public Task DeleteEntertainmentImageAsync(
            string? imageUrl,
            CancellationToken cancellationToken = default)
        {
            return DeleteImageAsync(
                imageUrl,
                "entertainment",
                cancellationToken);
        }

        // ==========================================
        // DELETE FACILITY IMAGE
        // ==========================================

        public Task DeleteFacilityImageAsync(
            string? imageUrl,
            CancellationToken cancellationToken = default)
        {
            return DeleteImageAsync(
                imageUrl,
                "facilities",
                cancellationToken);
        }

        // ==========================================
        // COMMON IMAGE DELETE METHOD
        // ==========================================

        private async Task DeleteImageAsync(
            string? imageUrl,
            string expectedFolder,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(imageUrl))
            {
                return;
            }

            if (!Uri.TryCreate(
                imageUrl,
                UriKind.Absolute,
                out var imageUri))
            {
                return;
            }

            var expectedHost = new Uri(_supabaseUrl).Host;

            // Only delete files belonging to this Supabase project.
            if (!string.Equals(
                imageUri.Host,
                expectedHost,
                StringComparison.OrdinalIgnoreCase))
            {
                return;
            }

            var segments = imageUri.AbsolutePath
                .Split(
                    '/',
                    StringSplitOptions.RemoveEmptyEntries);

            // Expected:
            // storage/v1/object/public/mall-images/folder/filename

            if (segments.Length != 7 ||
                segments[0] != "storage" ||
                segments[1] != "v1" ||
                segments[2] != "object" ||
                segments[3] != "public" ||
                segments[4] != "mall-images" ||
                segments[5] != expectedFolder)
            {
                return;
            }

            var fileName = Uri.UnescapeDataString(segments[6]);

            if (string.IsNullOrWhiteSpace(fileName) ||
                fileName.Contains('/') ||
                fileName.Contains('\\'))
            {
                return;
            }

            using var request = new HttpRequestMessage(
                HttpMethod.Delete,
                "storage/v1/object/mall-images");

            AddAuthenticationHeaders(request);

            request.Content = JsonContent.Create(new
            {
                prefixes = new[]
                {
                    $"{expectedFolder}/{fileName}"
                }
            });

            using var response = await _httpClient.SendAsync(
                request,
                cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync(
                    cancellationToken);

                throw new HttpRequestException(
                    $"Supabase image deletion failed: {error}");
            }
        }

        // ==========================================
        // SUPABASE AUTHENTICATION HEADERS
        // ==========================================

        private void AddAuthenticationHeaders(
            HttpRequestMessage request)
        {
            request.Headers.Add(
                "apikey",
                _secretKey);

            request.Headers.Authorization =
                new AuthenticationHeaderValue(
                    "Bearer",
                    _secretKey);
        }
    }
}
