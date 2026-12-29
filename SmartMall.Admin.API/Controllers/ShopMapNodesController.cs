
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace SmartMall.Admin.API.Controllers
{
    [ApiController]
    [Route("api/shops/map-nodes")]
    public class ShopMapNodesController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;

        public ShopMapNodesController(IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
        }

        // GET: api/shops/map-nodes
        [HttpGet]
        [Authorize(Policy = "Permission:shops.view")]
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
