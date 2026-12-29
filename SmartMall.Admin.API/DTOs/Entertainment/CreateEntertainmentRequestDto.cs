
namespace SmartMall.Admin.API.DTOs.Entertainment
{
    public class CreateEntertainmentRequestDto
    {
        public string Name { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public string? ImageUrl { get; set; }

        public string? UnitNumber { get; set; }

        public int FloorId { get; set; }

        public int CategoryId { get; set; }

        public int? MapNodeId { get; set; }

        public string? OpenTime { get; set; }

        public string? CloseTime { get; set; }

        public string Hotline { get; set; } = string.Empty;
    }
}
