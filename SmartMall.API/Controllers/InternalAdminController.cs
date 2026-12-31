

using Microsoft.AspNetCore.Mvc;

namespace SmartMall.API.Controllers
{
    [ApiController]
    [Route("internal/admin")]
    public class InternalAdminController : ControllerBase
    {
        [HttpGet("ping")]
        public IActionResult Ping()
        {
            return Ok(new
            {
                success = true,
                message = "Admin API authenticated successfully!",
                service = "SmartMall.API"
            });
        }
    }
}
