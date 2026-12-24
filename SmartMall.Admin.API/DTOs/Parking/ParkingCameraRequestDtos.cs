
namespace SmartMall.Admin.API.DTOs.Parking
{
    public class CreateParkingCameraRequestDto
    {
        public string CameraCode { get; set; } = string.Empty;
        public string CameraName { get; set; } = string.Empty;
        public int ParkingZoneId { get; set; }
        public int CameraRole { get; set; }
        public string SourceType { get; set; } = "IP";
        public string? SourceReference { get; set; }
    }

    public class UpdateParkingCameraRequestDto
    {
        public string CameraCode { get; set; } = string.Empty;
        public string CameraName { get; set; } = string.Empty;
        public int ParkingZoneId { get; set; }
        public int CameraRole { get; set; }
        public string SourceType { get; set; } = "IP";
        public string? SourceReference { get; set; }
    }

    public class UpdateParkingCameraStatusRequestDto
    {
        public bool IsActive { get; set; }
    }
}
