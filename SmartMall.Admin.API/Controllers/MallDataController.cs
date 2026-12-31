

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace SmartMall.Admin.API.Controllers
{
    [ApiController]
    [Route("api")]
    [Authorize(Roles = "MallOwner")]
    public class MallDataController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;

        public MallDataController(IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
        }

        // GET: api/floors
        [HttpGet("floors")]
        public async Task<IActionResult> GetFloors(
            CancellationToken cancellationToken)
        {
            return await ForwardGetRequest(
                "api/Floors",
                cancellationToken);
        }

        private async Task<IActionResult> ForwardGetRequest(
            string endpoint,
            CancellationToken cancellationToken)
        {
            try
            {
                var client = _httpClientFactory.CreateClient("MainApi");

                using var response = await client.GetAsync(
                    endpoint,
                    cancellationToken);

                var content = await response.Content.ReadAsStringAsync(
                    cancellationToken);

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
                return StatusCode(
                    StatusCodes.Status503ServiceUnavailable,
                    new
                    {
                        message = "Unable to connect to SmartMall Main API."
                    });
            }
            catch (TaskCanceledException)
            {
                return StatusCode(
                    StatusCodes.Status504GatewayTimeout,
                    new
                    {
                        message = "Main API request timed out."
                    });
            }
        }
    }
}
