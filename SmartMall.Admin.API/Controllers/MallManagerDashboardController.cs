
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace SmartMall.Admin.API.Controllers
{
    [ApiController]
    [Route("api/dashboard/mall-manager")]
    [Authorize(Policy = "Permission:dashboard.view")]
    public class MallManagerDashboardController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;

        public MallManagerDashboardController(
            IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
        }

        // GET: api/dashboard/mall-manager/summary
        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary()
        {
            try
            {
                var client = _httpClientFactory.CreateClient("MainApi");

                var response = await client.GetAsync(
                    "internal/admin/dashboard/mall-manager-summary");

                var content = await response.Content.ReadAsStringAsync();

                return new ContentResult
                {
                    StatusCode = (int)response.StatusCode,
                    Content = content,
                    ContentType = response.Content.Headers.ContentType?.ToString()
                                 ?? "application/json"
                };
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    success = false,
                    message = "Unable to connect to the Main API."
                });
            }
        }
    }
}
