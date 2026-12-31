
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;
using SmartMall.API.DTOs.Parking;
using SmartMall.API.Models;
using SmartMall.API.Services;

namespace SmartMall.API.Controllers
{
    // This controller handles internal parking management
    // requests received from the Admin API.
    [ApiController]
    [Route("internal/admin/parking")]
    public class InternalAdminParkingController : ControllerBase
    {
        // Provides access to the main SmartMall database.
        private readonly AppDbContext _context;

        // ASP.NET Core injects AppDbContext through dependency injection.Main API already injects ParkingService into ParkingController
        private readonly ParkingService _parkingService;

        public InternalAdminParkingController(
            AppDbContext context,
            ParkingService parkingService)
        {
            _context = context;
            _parkingService = parkingService;
        }

        // =====================================================
        // MALL FLOORS - LOOKUP DATA FOR THE ADMIN FORM
        // =====================================================

        // GET: internal/admin/parking/mall-floors
        // Returns existing mall floors so the admin can select one
        // when creating or editing a parking floor.
        [HttpGet("mall-floors")]
        public async Task<IActionResult> GetMallFloors()
        {
            var floors = await _context.Floors
                .AsNoTracking()
                .OrderBy(f => f.Level)
                .Select(f => new
                {
                    f.Id,
                    f.Name,
                    f.Level
                })
                .ToListAsync();

            return Ok(floors);
        }


        // =====================================================
        // PARKING FLOOR MANAGEMENT
        // =====================================================

        // GET: internal/admin/parking/floors
        // Returns all parking floors with their zone and slot counts.
        [HttpGet("floors")]
        public async Task<IActionResult> GetParkingFloors()
        {
            var floors = await _context.ParkingFloors
                .AsNoTracking()
                .Select(f => new
                {
                    f.Id,
                    f.Name,
                    f.FloorId,

                    // Get the related mall floor name.
                    MallFloorName = f.Floor != null
                        ? f.Floor.Name
                        : "",

                    // Count zones belonging to this parking floor.
                    TotalZones = f.ParkingZones.Count(),

                    // Count all parking slots inside those zones.
                    TotalSlots = f.ParkingZones
                        .SelectMany(z => z.ParkingSlots)
                        .Count()
                })
                .ToListAsync();

            return Ok(floors);
        }


        // POST: internal/admin/parking/floors
        // Creates a new parking floor.
        [HttpPost("floors")]
        public async Task<IActionResult> CreateParkingFloor(
            [FromBody] CreateParkingFloorDto dto)
        {
            // Validate the parking floor name.
            if (string.IsNullOrWhiteSpace(dto.Name))
            {
                return BadRequest(new
                {
                    message = "Parking floor name is required."
                });
            }

            // Validate the selected mall floor ID.
            if (dto.FloorId <= 0)
            {
                return BadRequest(new
                {
                    message = "Please select a valid mall floor."
                });
            }

            // Check whether the selected mall floor exists.
            var mallFloorExists = await _context.Floors
                .AnyAsync(f => f.Id == dto.FloorId);

            if (!mallFloorExists)
            {
                return BadRequest(new
                {
                    message = "The selected mall floor does not exist."
                });
            }

            // Convert the request DTO into a database entity.
            var parkingFloor = new ParkingFloor
            {
                Name = dto.Name.Trim(),
                FloorId = dto.FloorId
            };

            // Add the new entity to the database context.
            _context.ParkingFloors.Add(parkingFloor);

            // Save the new parking floor in the database.
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Parking floor created successfully.",
                id = parkingFloor.Id
            });
        }


        // PUT: internal/admin/parking/floors/5
        // Updates an existing parking floor.
        [HttpPut("floors/{id:int}")]
        public async Task<IActionResult> UpdateParkingFloor(
            int id,
            [FromBody] UpdateParkingFloorDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
            {
                return BadRequest(new
                {
                    message = "Parking floor name is required."
                });
            }

            if (dto.FloorId <= 0)
            {
                return BadRequest(new
                {
                    message = "Please select a valid mall floor."
                });
            }

            // Find the parking floor using its primary key.
            var parkingFloor = await _context.ParkingFloors
                .FirstOrDefaultAsync(f => f.Id == id);

            if (parkingFloor == null)
            {
                return NotFound(new
                {
                    message = "Parking floor not found."
                });
            }

            // Confirm that the selected mall floor exists.
            var mallFloorExists = await _context.Floors
                .AnyAsync(f => f.Id == dto.FloorId);

            if (!mallFloorExists)
            {
                return BadRequest(new
                {
                    message = "The selected mall floor does not exist."
                });
            }

            // Update the existing entity properties.
            parkingFloor.Name = dto.Name.Trim();
            parkingFloor.FloorId = dto.FloorId;

            // Save changes to the database.
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Parking floor updated successfully."
            });
        }


        // =====================================================
        // PARKING ZONE MANAGEMENT
        // =====================================================

        // GET: internal/admin/parking/zones
        // Returns zones with their parent floor and related counts.
        [HttpGet("zones")]
        public async Task<IActionResult> GetParkingZones()
        {
            var zones = await _context.ParkingZones
                .AsNoTracking()
                .Select(z => new
                {
                    z.Id,
                    z.Name,
                    z.ParkingFloorId,

                    // Get the name of the parent parking floor.
                    ParkingFloorName = z.ParkingFloor != null
                        ? z.ParkingFloor.Name
                        : "",

                    // Count parking slots inside this zone.
                    TotalSlots = z.ParkingSlots.Count(),

                    // Count cameras assigned to this zone.
                    TotalCameras = z.ParkingCameras.Count()
                })
                .ToListAsync();

            return Ok(zones);
        }


        // POST: internal/admin/parking/zones
        // Creates a new parking zone under an existing parking floor.
        [HttpPost("zones")]
        public async Task<IActionResult> CreateParkingZone(
            [FromBody] CreateParkingZoneDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
            {
                return BadRequest(new
                {
                    message = "Parking zone name is required."
                });
            }

            if (dto.ParkingFloorId <= 0)
            {
                return BadRequest(new
                {
                    message = "Please select a valid parking floor."
                });
            }

            // Check whether the selected parking floor exists.
            var parkingFloorExists = await _context.ParkingFloors
                .AnyAsync(f => f.Id == dto.ParkingFloorId);

            if (!parkingFloorExists)
            {
                return BadRequest(new
                {
                    message = "The selected parking floor does not exist."
                });
            }

            // Create a new parking zone entity.
            var parkingZone = new ParkingZone
            {
                Name = dto.Name.Trim(),
                ParkingFloorId = dto.ParkingFloorId
            };

            // Add the new zone to the database context.
            _context.ParkingZones.Add(parkingZone);

            // Save the new zone in the database.
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Parking zone created successfully.",
                id = parkingZone.Id
            });
        }


        // PUT: internal/admin/parking/zones/5
        // Updates an existing parking zone.
        [HttpPut("zones/{id:int}")]
        public async Task<IActionResult> UpdateParkingZone(
            int id,
            [FromBody] UpdateParkingZoneDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
            {
                return BadRequest(new
                {
                    message = "Parking zone name is required."
                });
            }

            if (dto.ParkingFloorId <= 0)
            {
                return BadRequest(new
                {
                    message = "Please select a valid parking floor."
                });
            }

            // Find the existing parking zone.
            var parkingZone = await _context.ParkingZones
                .FirstOrDefaultAsync(z => z.Id == id);

            if (parkingZone == null)
            {
                return NotFound(new
                {
                    message = "Parking zone not found."
                });
            }

            // Verify the new parent parking floor exists.
            var parkingFloorExists = await _context.ParkingFloors
                .AnyAsync(f => f.Id == dto.ParkingFloorId);

            if (!parkingFloorExists)
            {
                return BadRequest(new
                {
                    message = "The selected parking floor does not exist."
                });
            }

            // Update the zone details.
            parkingZone.Name = dto.Name.Trim();
            parkingZone.ParkingFloorId = dto.ParkingFloorId;

            // Save the updated zone.
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Parking zone updated successfully."
            });
        }

        // =====================================================
        // PARKING SLOT MANAGEMENT
        // =====================================================

        // GET: internal/admin/parking/slots
        // Returns all parking slots with their zone,
        // floor and current occupancy information.

        [HttpGet("slots")]
        public async Task<IActionResult> GetParkingSlots()
        {
            var slots = await _context.ParkingSlots
                .AsNoTracking()
                .Select(s => new
                {
                    s.Id,
                    s.SlotNumber,
                    s.ParkingZoneId,

                    ZoneName = s.ParkingZone != null
                        ? s.ParkingZone.Name
                        : "",

                    ParkingFloorId = s.ParkingZone != null
                        ? s.ParkingZone.ParkingFloorId
                        : 0,

                    ParkingFloorName = s.ParkingZone != null &&
                                       s.ParkingZone.ParkingFloor != null
                        ? s.ParkingZone.ParkingFloor.Name
                        : "",

                    IsOccupied = _context.ParkingSessions.Any(session =>
                        session.ParkingSlotId == s.Id &&
                        session.ExitTime == null)
                })
                .OrderBy(s => s.SlotNumber)
                .ToListAsync();

            return Ok(slots);
        }

        // =====================================================
        // CREATE PARKING SLOT
        // =====================================================

        // POST: internal/admin/parking/slots
        [HttpPost("slots")]
        public async Task<IActionResult> CreateParkingSlot(
            [FromBody] CreateParkingSlotDto dto)
        {
            // Validate slot number
            if (string.IsNullOrWhiteSpace(dto.SlotNumber))
            {
                return BadRequest(new
                {
                    message = "Slot number is required."
                });
            }

            // Validate parking zone
            if (dto.ParkingZoneId <= 0)
            {
                return BadRequest(new
                {
                    message = "Please select a valid parking zone."
                });
            }

            // Check whether the selected zone exists
            var zoneExists = await _context.ParkingZones
                .AnyAsync(z => z.Id == dto.ParkingZoneId);

            if (!zoneExists)
            {
                return BadRequest(new
                {
                    message = "Selected parking zone does not exist."
                });
            }

            var slotNumber = dto.SlotNumber.Trim();

            // Prevent duplicate slot numbers within the same zone
            var duplicateExists = await _context.ParkingSlots
                .AnyAsync(s =>
                    s.ParkingZoneId == dto.ParkingZoneId &&
                    s.SlotNumber.ToLower() == slotNumber.ToLower());

            if (duplicateExists)
            {
                return Conflict(new
                {
                    message = "This slot number already exists in the selected zone."
                });
            }

            // Create new parking slot
            var slot = new ParkingSlot
            {
                SlotNumber = slotNumber,
                ParkingZoneId = dto.ParkingZoneId
            };

            _context.ParkingSlots.Add(slot);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Parking slot created successfully.",
                id = slot.Id
            });
        }

        // =====================================================
        // UPDATE PARKING SLOT
        // =====================================================

        // PUT: internal/admin/parking/slots/{id}
        [HttpPut("slots/{id:int}")]
        public async Task<IActionResult> UpdateParkingSlot(
            int id,
            [FromBody] UpdateParkingSlotDto dto)
        {
            // Validate slot number
            if (string.IsNullOrWhiteSpace(dto.SlotNumber))
            {
                return BadRequest(new
                {
                    message = "Slot number is required."
                });
            }

            if (dto.ParkingZoneId <= 0)
            {
                return BadRequest(new
                {
                    message = "Please select a valid parking zone."
                });
            }

            // Find existing parking slot
            var slot = await _context.ParkingSlots
                .FirstOrDefaultAsync(s => s.Id == id);

            if (slot == null)
            {
                return NotFound(new
                {
                    message = "Parking slot not found."
                });
            }

            // Check whether the selected zone exists
            var zoneExists = await _context.ParkingZones
                .AnyAsync(z => z.Id == dto.ParkingZoneId);

            if (!zoneExists)
            {
                return BadRequest(new
                {
                    message = "Selected parking zone does not exist."
                });
            }

            // Do not move a slot to another zone while it is occupied
            var hasActiveSession = await _context.ParkingSessions
                .AnyAsync(session =>
                    session.ParkingSlotId == id &&
                    session.ExitTime == null);

            if (hasActiveSession && slot.ParkingZoneId != dto.ParkingZoneId)
            {
                return Conflict(new
                {
                    message = "Cannot change the zone while this parking slot is occupied."
                });
            }

            var slotNumber = dto.SlotNumber.Trim();

            // Check duplicate slot number, excluding the current slot
            var duplicateExists = await _context.ParkingSlots
                .AnyAsync(s =>
                    s.Id != id &&
                    s.ParkingZoneId == dto.ParkingZoneId &&
                    s.SlotNumber.ToLower() == slotNumber.ToLower());

            if (duplicateExists)
            {
                return Conflict(new
                {
                    message = "This slot number already exists in the selected zone."
                });
            }

            // Update parking slot details
            slot.SlotNumber = slotNumber;
            slot.ParkingZoneId = dto.ParkingZoneId;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Parking slot updated successfully."
            });
        }


        // =====================================================
        // PARKING CAMERA MANAGEMENT
        // =====================================================

        // GET: internal/admin/parking/cameras
        [HttpGet("cameras")]
        public async Task<IActionResult> GetParkingCameras()
        {
            var cameras = await _context.ParkingCameras
                .AsNoTracking()
                .Select(c => new
                {
                    c.Id,
                    c.CameraCode,
                    c.CameraName,
                    c.ParkingZoneId,

                    ZoneName = c.ParkingZone != null
                        ? c.ParkingZone.Name : "",

                    ParkingFloorName = c.ParkingZone != null &&
                                       c.ParkingZone.ParkingFloor != null
                        ? c.ParkingZone.ParkingFloor.Name : "",

                    CameraRole = (int)c.CameraRole,
                    CameraRoleName = c.CameraRole.ToString(),
                    c.SourceType,
                    c.SourceReference,
                    c.IsActive,
                    c.LastSeenAt
                })
                .OrderBy(c => c.CameraCode)
                .ToListAsync();

            return Ok(cameras);
        }

        // POST: internal/admin/parking/cameras
        [HttpPost("cameras")]
        public async Task<IActionResult> CreateParkingCamera(
            [FromBody] CreateParkingCameraDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.CameraCode))
                return BadRequest(new { message = "Camera code is required." });

            if (string.IsNullOrWhiteSpace(dto.CameraName))
                return BadRequest(new { message = "Camera name is required." });

            if (dto.ParkingZoneId <= 0)
                return BadRequest(new { message = "Please select a valid parking zone." });

            if (!Enum.IsDefined(typeof(ParkingCameraRole), dto.CameraRole))
                return BadRequest(new { message = "Invalid camera role." });

            var sourceType = dto.SourceType.Trim().ToUpperInvariant();

            if (sourceType != "USB" && sourceType != "IP" && sourceType != "RTSP")
                return BadRequest(new { message = "Source type must be USB, IP or RTSP." });

            var zoneExists = await _context.ParkingZones
                .AnyAsync(z => z.Id == dto.ParkingZoneId);

            if (!zoneExists)
                return BadRequest(new { message = "Selected parking zone does not exist." });

            var cameraCode = dto.CameraCode.Trim();

            var duplicateExists = await _context.ParkingCameras
                .AnyAsync(c => c.CameraCode.ToLower() == cameraCode.ToLower());

            if (duplicateExists)
                return Conflict(new { message = "Camera code already exists." });

            var camera = new ParkingCamera
            {
                CameraCode = cameraCode,
                CameraName = dto.CameraName.Trim(),
                ParkingZoneId = dto.ParkingZoneId,
                CameraRole = dto.CameraRole,
                SourceType = sourceType,
                SourceReference = dto.SourceReference?.Trim(),
                IsActive = true
            };

            _context.ParkingCameras.Add(camera);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Parking camera created successfully.",
                id = camera.Id
            });
        }

        // PUT: internal/admin/parking/cameras/{id}
        [HttpPut("cameras/{id:int}")]
        public async Task<IActionResult> UpdateParkingCamera(
            int id,
            [FromBody] UpdateParkingCameraDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.CameraCode))
                return BadRequest(new { message = "Camera code is required." });

            if (string.IsNullOrWhiteSpace(dto.CameraName))
                return BadRequest(new { message = "Camera name is required." });

            if (dto.ParkingZoneId <= 0)
                return BadRequest(new { message = "Please select a valid parking zone." });

            if (!Enum.IsDefined(typeof(ParkingCameraRole), dto.CameraRole))
                return BadRequest(new { message = "Invalid camera role." });

            var sourceType = dto.SourceType.Trim().ToUpperInvariant();

            if (sourceType != "USB" && sourceType != "IP" && sourceType != "RTSP")
                return BadRequest(new { message = "Source type must be USB, IP or RTSP." });

            var camera = await _context.ParkingCameras
                .FirstOrDefaultAsync(c => c.Id == id);

            if (camera == null)
                return NotFound(new { message = "Parking camera not found." });

            var zoneExists = await _context.ParkingZones
                .AnyAsync(z => z.Id == dto.ParkingZoneId);

            if (!zoneExists)
                return BadRequest(new { message = "Selected parking zone does not exist." });

            var cameraCode = dto.CameraCode.Trim();

            var duplicateExists = await _context.ParkingCameras
                .AnyAsync(c =>
                    c.Id != id &&
                    c.CameraCode.ToLower() == cameraCode.ToLower());

            if (duplicateExists)
                return Conflict(new { message = "Camera code already exists." });

            camera.CameraCode = cameraCode;
            camera.CameraName = dto.CameraName.Trim();
            camera.ParkingZoneId = dto.ParkingZoneId;
            camera.CameraRole = dto.CameraRole;
            camera.SourceType = sourceType;
            camera.SourceReference = dto.SourceReference?.Trim();

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Parking camera updated successfully."
            });
        }

        // PUT: internal/admin/parking/cameras/{id}/status
        [HttpPut("cameras/{id:int}/status")]
        public async Task<IActionResult> UpdateParkingCameraStatus(
            int id,
            [FromBody] UpdateParkingCameraStatusDto dto)
        {
            var camera = await _context.ParkingCameras
                .FirstOrDefaultAsync(c => c.Id == id);

            if (camera == null)
                return NotFound(new { message = "Parking camera not found." });

            camera.IsActive = dto.IsActive;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = dto.IsActive
                    ? "Camera activated successfully."
                    : "Camera deactivated successfully."
            });
        }


        // =====================================================
        // VEHICLE MANAGEMENT
        // =====================================================

        // GET: internal/admin/parking/vehicles
        [HttpGet("vehicles")]
        public async Task<IActionResult> GetParkingVehicles()
        {
            var vehicles = await _context.Vehicles
                .AsNoTracking()
                .Select(v => new
                {
                    v.Id,
                    v.LicensePlate,
                    v.NormalizedLicensePlate,

                    TotalSessions = v.ParkingSessions.Count(),

                    HasActiveSession = v.ParkingSessions
                        .Any(s => s.ExitTime == null)
                })
                .OrderBy(v => v.LicensePlate)
                .ToListAsync();

            return Ok(vehicles);
        }


        // =====================================================
        // PARKING SESSION MANAGEMENT
        // =====================================================

        // GET: internal/admin/parking/sessions
        [HttpGet("sessions")]
        public async Task<IActionResult> GetParkingSessions()
        {
            var sessions = await _context.ParkingSessions
                .AsNoTracking()
                .Select(s => new
                {
                    s.Id,

                    s.VehicleId,
                    LicensePlate = s.Vehicle != null
                        ? s.Vehicle.LicensePlate : "",

                    s.ParkingSlotId,
                    SlotNumber = s.ParkingSlot != null
                        ? s.ParkingSlot.SlotNumber : "",

                    s.ParkingZoneId,
                    ZoneName = s.ParkingZone != null
                        ? s.ParkingZone.Name : "",

                    s.EntryTime,
                    s.ExitTime,

                    s.EntryCameraId,
                    s.ExitCameraId,

                    s.LastDetectedAt,

                    IsActive = s.ExitTime == null
                })
                .OrderByDescending(s => s.EntryTime)
                .ToListAsync();

            var result = sessions.Select(s => new
            {
                s.Id,
                s.VehicleId,
                s.LicensePlate,
                s.ParkingSlotId,
                s.SlotNumber,
                s.ParkingZoneId,
                s.ZoneName,
                s.EntryTime,
                s.ExitTime,
                s.EntryCameraId,
                s.ExitCameraId,
                s.LastDetectedAt,
                s.IsActive,

                Duration = s.ExitTime.HasValue
                    ? (TimeSpan?)(s.ExitTime.Value - s.EntryTime)
                    : null
            });

            return Ok(result);
        }


        // ==========================================
        // MANUAL PARKING SESSION CHECK-OUT
        // ==========================================

        // POST: internal/admin/parking/sessions/5/manual-check-out
        [HttpPost("sessions/{sessionId:int}/manual-check-out")]
        public async Task<IActionResult> ManualCheckOut(int sessionId)
        {
            try
            {
                var session = await _parkingService.CheckOutAsync(sessionId);

                return Ok(new
                {
                    success = true,
                    message = "Parking session manually checked out successfully.",
                    session
                });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new
                {
                    success = false,
                    message = ex.Message
                });
            }
        }

        // GET: internal/admin/parking/rates
        [HttpGet("rates")]
        public async Task<IActionResult> GetParkingRates()
        {
            var rates = await _context.ParkingRates
                .AsNoTracking()
                .OrderBy(r => r.RateName)
                .Select(r => new
                {
                    r.Id,
                    r.RateName,
                    r.HourlyRate,
                    r.EffectiveFrom,
                    r.EffectiveTo,
                    r.IsActive
                })
                .ToListAsync();

            return Ok(rates);
        }

        // POST: internal/admin/parking/rates
        [HttpPost("rates")]
        public async Task<IActionResult> CreateParkingRate(
            [FromBody] ParkingRateDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.RateName))
                return BadRequest(new { message = "Rate name is required." });

            if (dto.HourlyRate <= 0)
                return BadRequest(new { message = "Hourly rate must be greater than zero." });

            if (dto.EffectiveTo.HasValue &&
                dto.EffectiveTo.Value < dto.EffectiveFrom)
            {
                return BadRequest(new
                {
                    message = "Effective To cannot be earlier than Effective From."
                });
            }

            dto.EffectiveFrom = EnsureUtc(dto.EffectiveFrom);

            if (dto.EffectiveTo.HasValue)
            {
                dto.EffectiveTo = EnsureUtc(dto.EffectiveTo.Value);
            }

            var rateName = dto.RateName.Trim();


            var duplicateExists = await _context.ParkingRates
                .AnyAsync(r =>
                    r.RateName.ToLower() == rateName.ToLower() &&
                    r.IsActive &&
                    (!r.EffectiveTo.HasValue ||
                     r.EffectiveTo.Value >= dto.EffectiveFrom) &&
                    (!dto.EffectiveTo.HasValue ||
                     r.EffectiveFrom <= dto.EffectiveTo.Value));


            if (duplicateExists)
                return Conflict(new
                {
                    message = "An active rate with this name already overlaps the selected period."
                });

            var rate = new ParkingRate
            {
                RateName = rateName,
                HourlyRate = dto.HourlyRate,
                EffectiveFrom = dto.EffectiveFrom,
                EffectiveTo = dto.EffectiveTo,
                IsActive = dto.IsActive
            };

            _context.ParkingRates.Add(rate);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Parking rate created successfully.",
                id = rate.Id
            });
        }

        // PUT: internal/admin/parking/rates/5
        [HttpPut("rates/{id:long}")]
        public async Task<IActionResult> UpdateParkingRate(
            long id,
            [FromBody] ParkingRateDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.RateName))
                return BadRequest(new { message = "Rate name is required." });

            if (dto.HourlyRate <= 0)
                return BadRequest(new { message = "Hourly rate must be greater than zero." });

            if (dto.EffectiveTo.HasValue &&
                dto.EffectiveTo.Value < dto.EffectiveFrom)
            {
                return BadRequest(new
                {
                    message = "Effective To cannot be earlier than Effective From."
                });
            }

            var rate = await _context.ParkingRates
                .FirstOrDefaultAsync(r => r.Id == id);

            if (rate == null)
                return NotFound(new { message = "Parking rate not found." });

            dto.EffectiveFrom = EnsureUtc(dto.EffectiveFrom);

            if (dto.EffectiveTo.HasValue)
            {
                dto.EffectiveTo = EnsureUtc(dto.EffectiveTo.Value);
            }

            var rateName = dto.RateName.Trim();

            var duplicateExists = await _context.ParkingRates
                .AnyAsync(r =>
                    r.Id != id &&
                    r.RateName.ToLower() == rateName.ToLower() &&
                    r.IsActive &&
                    (!r.EffectiveTo.HasValue ||
                     r.EffectiveTo.Value >= dto.EffectiveFrom) &&
                    (!dto.EffectiveTo.HasValue ||
                     r.EffectiveFrom <= dto.EffectiveTo.Value));

            if (duplicateExists)
                return Conflict(new
                {
                    message = "An active rate with this name already overlaps the selected period."
                });

            rate.RateName = rateName;
            rate.HourlyRate = dto.HourlyRate;
            rate.EffectiveFrom = dto.EffectiveFrom;
            rate.EffectiveTo = dto.EffectiveTo;
            rate.IsActive = dto.IsActive;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Parking rate updated successfully."
            });
        }


        // PUT: internal/admin/parking/rates/5/status
        [HttpPut("rates/{id:long}/status")]
        public async Task<IActionResult> UpdateParkingRateStatus(
            long id,
            [FromBody] bool isActive)
        {
            var rate = await _context.ParkingRates
                .FirstOrDefaultAsync(r => r.Id == id);

            if (rate == null)
                return NotFound(new { message = "Parking rate not found." });

            rate.IsActive = isActive;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = isActive
                    ? "Parking rate activated successfully."
                    : "Parking rate deactivated successfully."
            });
        }

        private static DateTime EnsureUtc(DateTime date)
        {
            return date.Kind == DateTimeKind.Unspecified
                ? DateTime.SpecifyKind(date, DateTimeKind.Utc)
                : date.ToUniversalTime();
        }


        // GET: internal/admin/parking/detection-events
        [HttpGet("detection-events")]
        public async Task<IActionResult> GetDetectionEvents()
        {
            var events = await _context.ParkingDetectionEvents
                .AsNoTracking()
                .OrderByDescending(e => e.DetectedAt)
                .Select(e => new
                {
                    e.Id,

                    // Vehicle information
                    e.VehicleId,
                    VehicleNumber = e.Vehicle != null
                        ? e.Vehicle.LicensePlate
                        : null,

                    // Camera information
                    e.ParkingCameraId,
                    CameraCode = e.ParkingCamera!.CameraCode,
                    CameraName = e.ParkingCamera.CameraName,
                    CameraRole = e.ParkingCamera.CameraRole.ToString(),

                    // Detection information
                    e.RawLicensePlate,
                    e.NormalizedLicensePlate,
                    e.Confidence,
                    e.DetectedAt,
                    e.ImageReference,
                    e.IsMatched,
                    e.ProcessingMessage,

                    // Related parking session
                    e.ParkingSessionId
                })
                .ToListAsync();

            return Ok(events);
        }

        // =====================================================
        // PARKING REPORTS
        // =====================================================

        // GET: internal/admin/parking/reports
        [HttpGet("reports")]
        public async Task<IActionResult> GetParkingReports(
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
        {
            // Validate date range
            if (fromDate.HasValue &&
                toDate.HasValue &&
                fromDate.Value.Date > toDate.Value.Date)
            {
                return BadRequest(new
                {
                    message = "From date cannot be later than To date."
                });
            }

            // Convert date filters to UTC.
            // ToDate is exclusive, so the selected end date is included.
            DateTime? startDate = fromDate.HasValue
                ? EnsureUtc(fromDate.Value.Date)
                : null;

            DateTime? endDateExclusive = toDate.HasValue
                ? EnsureUtc(toDate.Value.Date.AddDays(1))
                : null;


            // =====================================================
            // 1. PARKING SESSION REPORT
            // =====================================================

            var sessionsQuery = _context.ParkingSessions
                .AsNoTracking()
                .AsQueryable();

            if (startDate.HasValue)
            {
                sessionsQuery = sessionsQuery.Where(s =>
                    s.EntryTime >= startDate.Value);
            }

            if (endDateExclusive.HasValue)
            {
                sessionsQuery = sessionsQuery.Where(s =>
                    s.EntryTime < endDateExclusive.Value);
            }

            var totalSessions = await sessionsQuery.CountAsync();

            var activeSessions = await sessionsQuery
                .CountAsync(s => s.ExitTime == null);

            var completedSessions = await sessionsQuery
                .Where(s => s.ExitTime != null)
                .Select(s => new
                {
                    s.EntryTime,
                    s.ExitTime
                })
                .ToListAsync();

            var averageDurationMinutes = completedSessions.Any()
                ? completedSessions.Average(s =>
                    (s.ExitTime!.Value - s.EntryTime).TotalMinutes)
                : 0;


            // =====================================================
            // 2. PARKING OCCUPANCY REPORT
            // Current occupancy, independent of date filters.
            // =====================================================

            var totalSlots = await _context.ParkingSlots
                .CountAsync();

            var occupiedSlots = await _context.ParkingSessions
                .Where(s =>
                    s.ExitTime == null &&
                    s.ParkingSlotId != null)
                .Select(s => s.ParkingSlotId)
                .Distinct()
                .CountAsync();

            var availableSlots = totalSlots - occupiedSlots;

            var occupancyPercentage = totalSlots > 0
                ? Math.Round(
                    (decimal)occupiedSlots / totalSlots * 100, 2)
                : 0;


            // =====================================================
            // 3. ANPR DETECTION REPORT
            // =====================================================

            var detectionsQuery = _context.ParkingDetectionEvents
                .AsNoTracking()
                .AsQueryable();

            if (startDate.HasValue)
            {
                detectionsQuery = detectionsQuery.Where(e =>
                    e.DetectedAt >= startDate.Value);
            }

            if (endDateExclusive.HasValue)
            {
                detectionsQuery = detectionsQuery.Where(e =>
                    e.DetectedAt < endDateExclusive.Value);
            }

            var totalDetections = await detectionsQuery.CountAsync();

            var matchedDetections = await detectionsQuery
                .CountAsync(e => e.IsMatched);

            var unmatchedDetections = await detectionsQuery
                .CountAsync(e => !e.IsMatched);

            var detectionMatchPercentage = totalDetections > 0
                ? Math.Round(
                    (decimal)matchedDetections / totalDetections * 100, 2)
                : 0;


            // =====================================================
            // 4. RETURN REPORT SUMMARY
            // =====================================================

            return Ok(new
            {
                dateRange = new
                {
                    fromDate,
                    toDate
                },

                sessionSummary = new
                {
                    totalSessions,
                    activeSessions,
                    completedSessions = completedSessions.Count,
                    averageDurationMinutes = Math.Round(
                        averageDurationMinutes, 2)
                },

                occupancySummary = new
                {
                    totalSlots,
                    occupiedSlots,
                    availableSlots,
                    occupancyPercentage
                },

                detectionSummary = new
                {
                    totalDetections,
                    matchedDetections,
                    unmatchedDetections,
                    detectionMatchPercentage
                }
            });
        }



    }
}
