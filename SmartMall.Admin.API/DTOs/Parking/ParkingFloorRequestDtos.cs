
namespace SmartMall.Admin.API.DTOs.Parking
{
    // Request data received from the Admin Frontend
    // when creating a parking floor.
    public class CreateParkingFloorRequestDto
    {
        // Name entered by the Parking Manager.
        public string Name { get; set; } = string.Empty;

        // Existing mall Floor ID selected by the manager.
        public int FloorId { get; set; }
    }

    // Request data received when editing a parking floor.
    public class UpdateParkingFloorRequestDto
    {
        public string Name { get; set; } = string.Empty;

        public int FloorId { get; set; }
    }
}
