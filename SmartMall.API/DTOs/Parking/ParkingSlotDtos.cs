namespace SmartMall.API.DTOs.Parking
{
    // Used when creating a new parking slot
    public class CreateParkingSlotDto
    {
        public string SlotNumber { get; set; } = string.Empty;
        public int ParkingZoneId { get; set; }
    }

    // Used when updating an existing parking slot
    public class UpdateParkingSlotDto
    {
        public string SlotNumber { get; set; } = string.Empty;
        public int ParkingZoneId { get; set; }
    }
}
