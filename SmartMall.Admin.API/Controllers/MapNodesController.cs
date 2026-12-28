using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace SmartMall.Admin.API.Controllers
{
    [ApiController]
    [Route("api/map-nodes")]
    public class MapNodesController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;

        public MapNodesController(IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
        }

        // GET: api/map-nodes
        [HttpGet]
        [Authorize(Policy = "Permission:mapnodes.view")]
        public async Task<IActionResult> GetMapNodes()
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.GetAsync("api/MapNodes");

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
    }
}