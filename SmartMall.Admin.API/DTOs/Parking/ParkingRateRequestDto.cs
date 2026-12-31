namespace SmartMall.Admin.API.DTOs.Parking
{
    public class ParkingRateRequestDto
    {
        public string RateName { get; set; } = string.Empty;

        public decimal HourlyRate { get; set; }

        public DateTime EffectiveFrom { get; set; }

        public DateTime? EffectiveTo { get; set; }

        public bool IsActive { get; set; } = true;
    }
}