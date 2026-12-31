namespace SmartMall.Admin.API.DTOs.Parking
{
    public class CreateParkingSlotRequestDto
    {
        public string SlotNumber { get; set; } = string.Empty;
        public int ParkingZoneId { get; set; }
    }

    public class UpdateParkingSlotRequestDto
    {
        public string SlotNumber { get; set; } = string.Empty;
        public int ParkingZoneId { get; set; }
    }
}