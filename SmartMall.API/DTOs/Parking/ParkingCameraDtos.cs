
using SmartMall.API.Models;

namespace SmartMall.API.DTOs.Parking
{
    public class CreateParkingCameraDto
    {
        public string CameraCode { get; set; } = string.Empty;
        public string CameraName { get; set; } = string.Empty;
        public int ParkingZoneId { get; set; }
        public ParkingCameraRole CameraRole { get; set; }
        public string SourceType { get; set; } = "IP";
        public string? SourceReference { get; set; }
    }

    public class UpdateParkingCameraDto
    {
        public string CameraCode { get; set; } = string.Empty;
        public string CameraName { get; set; } = string.Empty;
        public int ParkingZoneId { get; set; }
        public ParkingCameraRole CameraRole { get; set; }
        public string SourceType { get; set; } = "IP";
        public string? SourceReference { get; set; }
    }

    public class UpdateParkingCameraStatusDto
    {
        public bool IsActive { get; set; }
    }
}
