
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using SmartMall.Admin.API.DTOs.Map;
using System.Net.Http.Json;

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


        // POST: api/technical/map-management/nodes
        // Forwards a new map node request to the Main API.
        [HttpPost("nodes")]
        public async Task<IActionResult> CreateMapNode(
            [FromBody] CreateMapNodeRequest request)
        {
            // Create the configured Main API HTTP client.
            // The existing signing handler adds the HMAC headers.
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // Forward the node details to the Main API.
                var response = await client.PostAsJsonAsync(
                    "internal/admin/map/nodes",
                    request
                );

                // Read the response from the Main API.
                var responseBody =
                    await response.Content.ReadAsStringAsync();

                // Return the original Main API status and response.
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

        // PUT: api/technical/map-management/nodes/{id}
        // Forwards the update request to the Main API.
        [HttpPut("nodes/{id}")]
        public async Task<IActionResult> UpdateMapNode(
            int id,
            [FromBody] UpdateMapNodeRequest request)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // Forward the updated node information to the Main API.
                var response = await client.PutAsJsonAsync(
                    $"internal/admin/map/nodes/{id}",
                    request);

                // Read the response returned by the Main API.
                var responseBody =
                    await response.Content.ReadAsStringAsync();

                // Return the Main API response to the frontend.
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

        // DELETE: api/technical/map-management/nodes/{id}
        // Forwards the delete request to the Main API.
        [HttpDelete("nodes/{id}")]
        public async Task<IActionResult> DeleteMapNode(int id)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // Send the delete request to the Main API.
                var response = await client.DeleteAsync(
                    $"internal/admin/map/nodes/{id}");

                // Read the response returned by the Main API.
                var responseBody =
                    await response.Content.ReadAsStringAsync();

                // Return the Main API response to the frontend.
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


        /*--------------------------------------
                    Map Edges
       --------------------------------------*/

        // GET: api/technical/map-management/edges
        // Forwards the request to the Main API to retrieve map edges.
        [HttpGet("edges")]
        public async Task<IActionResult> GetMapEdges()
        {
            // Create the configured Main API HTTP client.
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                // Request existing map edges from the Main API.
                var response = await client.GetAsync(
                    "internal/admin/map/edges");

                // Read the response returned by the Main API.
                var responseBody =
                    await response.Content.ReadAsStringAsync();

                // Forward the Main API response to the frontend.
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


        // POST: api/technical/map-management/edges
        // Forwards a new map edge request to the Main API.
        [HttpPost("edges")]
        public async Task<IActionResult> CreateMapEdge(
            [FromBody] MapEdgeRequest request)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.PostAsJsonAsync(
                    "internal/admin/map/edges",
                    request);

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


        // PUT: api/technical/map-management/edges/{id}
        // Forwards the update request to the Main API.
        [HttpPut("edges/{id}")]
        public async Task<IActionResult> UpdateMapEdge(
            int id,
            [FromBody] MapEdgeRequest request)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.PutAsJsonAsync(
                    $"internal/admin/map/edges/{id}",
                    request);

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


        // DELETE: api/technical/map-management/edges/{id}
        // Forwards the delete request to the Main API.
        [HttpDelete("edges/{id}")]
        public async Task<IActionResult> DeleteMapEdge(int id)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.DeleteAsync(
                    $"internal/admin/map/edges/{id}");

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


    }
}
