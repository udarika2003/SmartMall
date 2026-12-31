
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartMall.Admin.API.DTOs.Parking;
using System.Net.Http.Json;

namespace SmartMall.Admin.API.Controllers
{
    [ApiController]
    [Route("api/parking-management")]
    public class ParkingManagementController : ControllerBase
    {
        // Used to create the configured Main API HTTP client.
        private readonly IHttpClientFactory _httpClientFactory;

        // ASP.NET Core injects IHttpClientFactory automatically.
        public ParkingManagementController(
            IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
        }

        // =====================================================
        // MALL FLOOR LOOKUP
        // =====================================================

        // GET: api/parking-management/mall-floors
        // Retrieves existing mall floors for the floor selection dropdown.
        [HttpGet("mall-floors")]
        [Authorize(Policy = "Permission:parking.view")]
        public async Task<IActionResult> GetMallFloors()
        {
            return await ForwardGet(
                "internal/admin/parking/mall-floors");
        }


        // =====================================================
        // PARKING FLOOR MANAGEMENT
        // =====================================================

        // GET: api/parking-management/floors
        // Retrieves all parking floors.
        [HttpGet("floors")]
        [Authorize(Policy = "Permission:parking.view")]
        public async Task<IActionResult> GetParkingFloors()
        {
            return await ForwardGet(
                "internal/admin/parking/floors");
        }

        // POST: api/parking-management/floors
        // Creates a new parking floor.
        [HttpPost("floors")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> CreateParkingFloor(
            [FromBody] CreateParkingFloorRequestDto dto)
        {
            return await ForwardPost(
                "internal/admin/parking/floors", dto);
        }

        // PUT: api/parking-management/floors/5
        // Updates an existing parking floor.
        [HttpPut("floors/{id:int}")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> UpdateParkingFloor(
            int id,
            [FromBody] UpdateParkingFloorRequestDto dto)
        {
            return await ForwardPut(
                $"internal/admin/parking/floors/{id}", dto);
        }


        // =====================================================
        // PARKING ZONE MANAGEMENT
        // =====================================================

        // GET: api/parking-management/zones
        // Retrieves all parking zones.
        [HttpGet("zones")]
        [Authorize(Policy = "Permission:parking.view")]
        public async Task<IActionResult> GetParkingZones()
        {
            return await ForwardGet(
                "internal/admin/parking/zones");
        }

        // POST: api/parking-management/zones
        // Creates a new parking zone.
        [HttpPost("zones")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> CreateParkingZone(
            [FromBody] CreateParkingZoneRequestDto dto)
        {
            return await ForwardPost(
                "internal/admin/parking/zones", dto);
        }

        // PUT: api/parking-management/zones/5
        // Updates an existing parking zone.
        [HttpPut("zones/{id:int}")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> UpdateParkingZone(
            int id,
            [FromBody] UpdateParkingZoneRequestDto dto)
        {
            return await ForwardPut(
                $"internal/admin/parking/zones/{id}", dto);
        }


        // =====================================================
        // COMMON HTTP REQUEST METHODS
        // =====================================================

        // Used for GET requests to the Main API.
        private async Task<IActionResult> ForwardGet(string url)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.GetAsync(url);

                return await CreateResponse(response);
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Could not connect to Main API."
                });
            }
        }

        // Used for POST requests to the Main API.
        private async Task<IActionResult> ForwardPost<T>(
            string url, T dto)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.PostAsJsonAsync(url, dto);

                return await CreateResponse(response);
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Could not connect to Main API."
                });
            }
        }

        // Used for PUT requests to the Main API.
        private async Task<IActionResult> ForwardPut<T>(
            string url, T dto)
        {
            var client = _httpClientFactory.CreateClient("MainApi");

            try
            {
                var response = await client.PutAsJsonAsync(url, dto);

                return await CreateResponse(response);
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Could not connect to Main API."
                });
            }
        }

        // Converts the Main API response into an Admin API response.
        // This preserves the original status code and response body.
        private static async Task<IActionResult> CreateResponse(
            HttpResponseMessage response)
        {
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

        // =====================================================
        // PARKING SLOT MANAGEMENT
        // =====================================================

        // GET: api/parking-management/slots
        [HttpGet("slots")]
        [Authorize(Policy = "Permission:parking.view")]
        public async Task<IActionResult> GetParkingSlots()
        {
            return await ForwardGet("internal/admin/parking/slots");
        }

        // POST: api/parking-management/slots
        [HttpPost("slots")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> CreateParkingSlot(
            [FromBody] CreateParkingSlotRequestDto dto)
        {
            return await ForwardPost("internal/admin/parking/slots", dto);
        }

        // PUT: api/parking-management/slots/{id}
        [HttpPut("slots/{id:int}")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> UpdateParkingSlot(
            int id,
            [FromBody] UpdateParkingSlotRequestDto dto)
        {
            return await ForwardPut(
                $"internal/admin/parking/slots/{id}", dto);
        }


        // =====================================================
        // PARKING CAMERA MANAGEMENT
        // =====================================================

        // GET: api/parking-management/cameras
        [HttpGet("cameras")]
        [Authorize(Policy = "Permission:parking.view")]
        public async Task<IActionResult> GetParkingCameras()
        {
            return await ForwardGet("internal/admin/parking/cameras");
        }

        // POST: api/parking-management/cameras
        [HttpPost("cameras")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> CreateParkingCamera(
            [FromBody] CreateParkingCameraRequestDto dto)
        {
            return await ForwardPost("internal/admin/parking/cameras", dto);
        }

        // PUT: api/parking-management/cameras/{id}
        [HttpPut("cameras/{id:int}")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> UpdateParkingCamera(
            int id,
            [FromBody] UpdateParkingCameraRequestDto dto)
        {
            return await ForwardPut(
                $"internal/admin/parking/cameras/{id}", dto);
        }

        // PUT: api/parking-management/cameras/{id}/status
        [HttpPut("cameras/{id:int}/status")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> UpdateParkingCameraStatus(
            int id,
            [FromBody] UpdateParkingCameraStatusRequestDto dto)
        {
            return await ForwardPut(
                $"internal/admin/parking/cameras/{id}/status", dto);
        }



        // =====================================================
        // VEHICLE MANAGEMENT
        // =====================================================

        // GET: api/parking-management/vehicles
        [HttpGet("vehicles")]
        [Authorize(Policy = "Permission:parking.view")]
        public async Task<IActionResult> GetParkingVehicles()
        {
            return await ForwardGet(
                "internal/admin/parking/vehicles");
        }

        // =====================================================
        // PARKING SESSION MANAGEMENT
        // =====================================================

        // GET: api/parking-management/sessions
        [HttpGet("sessions")]
        [Authorize(Policy = "Permission:parking.view")]
        public async Task<IActionResult> GetParkingSessions()
        {
            return await ForwardGet(
                "internal/admin/parking/sessions");
        }


        // ==========================================
        // MANUAL PARKING SESSION CHECK-OUT
        // ==========================================

        // POST: api/parking-management/sessions/5/manual-check-out
        [HttpPost("sessions/{sessionId:int}/manual-check-out")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> ManualCheckOut(int sessionId)
        {
            return await ForwardPost(
                $"internal/admin/parking/sessions/{sessionId}/manual-check-out",
                new { });
        }


        // =====================================================
        // PARKING RATE MANAGEMENT
        // =====================================================

        // GET: api/parking-management/rates
        [HttpGet("rates")]
        [Authorize(Policy = "Permission:parking.view")]
        public async Task<IActionResult> GetParkingRates()
        {
            return await ForwardGet(
                "internal/admin/parking/rates");
        }

        // POST: api/parking-management/rates
        [HttpPost("rates")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> CreateParkingRate(
            [FromBody] ParkingRateRequestDto dto)
        {
            return await ForwardPost(
                "internal/admin/parking/rates", dto);
        }

        // PUT: api/parking-management/rates/5
        [HttpPut("rates/{id:long}")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> UpdateParkingRate(
            long id,
            [FromBody] ParkingRateRequestDto dto)
        {
            return await ForwardPut(
                $"internal/admin/parking/rates/{id}", dto);
        }

        // PUT: api/parking-management/rates/5/status
        [HttpPut("rates/{id:long}/status")]
        [Authorize(Policy = "Permission:parking.manage")]
        public async Task<IActionResult> UpdateParkingRateStatus(
            long id,
            [FromBody] bool isActive)
        {
            return await ForwardPut(
                $"internal/admin/parking/rates/{id}/status",
                isActive);
        }



        // GET: api/parking-management/detection-events
        [HttpGet("detection-events")]
        [Authorize(Policy = "Permission:parking.view")]
        public async Task<IActionResult> GetDetectionEvents()
        {
            return await ForwardGet(
                "internal/admin/parking/detection-events");
        }

        // GET: api/parking-management/reports
        [HttpGet("reports")]
        [Authorize(Policy = "Permission:parking.view")]
        public async Task<IActionResult> GetParkingReports(
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
        {
            var query = new List<string>();

            if (fromDate.HasValue)
            {
                query.Add($"fromDate={fromDate.Value:yyyy-MM-dd}");
            }

            if (toDate.HasValue)
            {
                query.Add($"toDate={toDate.Value:yyyy-MM-dd}");
            }

            var endpoint = "internal/admin/parking/reports";

            if (query.Count > 0)
            {
                endpoint += "?" + string.Join("&", query);
            }

            return await ForwardGet(endpoint);
        }

    }
}
