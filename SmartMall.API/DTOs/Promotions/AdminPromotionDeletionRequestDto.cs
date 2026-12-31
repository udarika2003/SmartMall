namespace SmartMall.API.DTOs.Promotions
{
    public class AdminPromotionDeletionRequestDto
    {
        public string DeletedByUserId { get; set; } = string.Empty;

        public string DeletedByName { get; set; } = string.Empty;

        public string DeletedByEmail { get; set; } = string.Empty;

        public string? DeletionReason { get; set; }
    }
}