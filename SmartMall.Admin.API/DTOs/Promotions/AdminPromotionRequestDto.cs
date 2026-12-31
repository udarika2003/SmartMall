
namespace SmartMall.Admin.API.DTOs.Promotions
{
    public class AdminPromotionRequestDto
    {
        public string Title { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public DateTime? ValidFrom { get; set; }

        public DateTime? ValidUntil { get; set; }

        public bool IsActive { get; set; } = true;

        public int CategoryId { get; set; }

        public int? ShopId { get; set; }

        public int? FoodDiningId { get; set; }

        public int? EntertainmentId { get; set; }

        public string? StoreName { get; set; }

        public int? MapNodeId { get; set; }
    }
}
