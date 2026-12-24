
namespace SmartMall.API.DTOs.Parking
{
    // DTO used when creating a new parking zone.
    public class CreateParkingZoneDto
    {
        // Name of the parking zone.
        public string Name { get; set; } = string.Empty;

        // ID of the parking floor to which this zone belongs.
        public int ParkingFloorId { get; set; }
    }


    // DTO used when updating an existing parking zone.
    public class UpdateParkingZoneDto
    {
        // Updated parking zone name.
        public string Name { get; set; } = string.Empty;

        // Parking floor ID associated with this zone.
        public int ParkingFloorId { get; set; }
    }
}
