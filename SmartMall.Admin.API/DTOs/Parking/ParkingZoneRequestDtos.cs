
namespace SmartMall.Admin.API.DTOs.Parking
{
    // Request data received when creating a parking zone.
    public class CreateParkingZoneRequestDto
    {
        // Name of the new zone.
        public string Name { get; set; } = string.Empty;

        // Parking floor to which this zone belongs.
        public int ParkingFloorId { get; set; }
    }

    // Request data received when editing an existing zone.
    public class UpdateParkingZoneRequestDto
    {
        public string Name { get; set; } = string.Empty;

        public int ParkingFloorId { get; set; }
    }
}
