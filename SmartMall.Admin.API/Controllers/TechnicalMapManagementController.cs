
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace SmartMall.Admin.API.Controllers
{
    // Handles map management requests from the Admin Panel.
    [ApiController]
    [Route("api/technical/map-management")]
    public class TechnicalMapManagementController : ControllerBase
    {
        // Used to create the configured Main API HTTP client.
        private readonly IHttpClientFactory _httpClientFactory;

        // ASP.NET Core injects IHttpClientFactory automatically.
        public TechnicalMapManagementController(
            IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
        }

        // GET: api/technical/map-management/nodes
        // Retrieves existing map nodes from the Main API.
        [HttpGet("nodes")]
        // TODO: Add the actual Technical Officer view permission
        // after confirming its registered permission name.
        public async Task<IActionResult> GetMapNodes()
        {
            // Create the existing MainApi client.
            // Its configured signing handler adds HMAC headers.
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // Forward the request to the Main SmartMall Backend.
                var response = await client.GetAsync(
                    "internal/admin/map/nodes");

                // Read the response returned by the Main API.
                var responseBody =
                    await response.Content.ReadAsStringAsync();

                // Preserve the Main API status code and response.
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
                // Return an error if the Main API cannot be reached.
                return StatusCode(502, new
                {
                    message = "Could not connect to Main API."
                });
            }
        }
    }
}
