
namespace SmartMall.API.DTOs.Parking
{
    // DTO used when creating a new parking floor.
    public class CreateParkingFloorDto
    {
        // Name of the parking floor.
        public string Name { get; set; } = string.Empty;

        // ID of the existing mall floor.
        // This connects the parking floor to a mall floor.
        public int FloorId { get; set; }
    }


    // DTO used when updating an existing parking floor.
    public class UpdateParkingFloorDto
    {
        // Updated parking floor name.
        public string Name { get; set; } = string.Empty;

        // Mall floor ID associated with this parking floor.
        public int FloorId { get; set; }
    }
}
