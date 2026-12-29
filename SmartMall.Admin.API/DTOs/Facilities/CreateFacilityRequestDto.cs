namespace SmartMall.Admin.API.DTOs.Facilities
{
    public class CreateFacilityRequestDto
    {
        public string Name { get; set; } = string.Empty;

        public string LocationText { get; set; } = string.Empty;

        public string IconUrl { get; set; } = string.Empty;

        public int? FloorId { get; set; }

        public int? MapNodeId { get; set; }
    }
}