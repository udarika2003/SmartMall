
namespace SmartMall.API.Models
{
    public class Promotion
    {
        // Unique ID for each promotion.
        public int Id { get; set; }

        // Promotion title and description.
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;

        // Image displayed on the Promotions & Offers card.
        public string? ImageUrl { get; set; }

        // Promotion validity period.
        public DateTime? ValidFrom { get; set; }
        public DateTime? ValidUntil { get; set; }

        // Whether this promotion is active.
        public bool IsActive { get; set; } = true;

        // Category relationship.
        public int CategoryId { get; set; }
        public Category? Category { get; set; }

        // Promotion belongs to a shop, if applicable.
        public int? ShopId { get; set; }
        public Shop? Shop { get; set; }

        // Promotion belongs to a food outlet, if applicable.
        public int? FoodDiningId { get; set; }
        public FoodDining? FoodDining { get; set; }

        // Promotion belongs to an entertainment business, if applicable.
        public int? EntertainmentId { get; set; }
        public EntertainmentModel? Entertainment { get; set; }

        public string? StoreName { get; set; }
        public int? MapNodeId { get; set; }

        public bool IsDeleted { get; set; } = false;

        public string? DeletedBy { get; set; }

        public DateTime? DeletedAt { get; set; }

        public string? DeletionReason { get; set; }
    }
}
