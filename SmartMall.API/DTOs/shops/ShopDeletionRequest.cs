namespace SmartMall.API.DTOs.Shops
{
    public class ShopDeletionRequest
    {
        public string DeletedByUserId { get; set; } = string.Empty;

        public string DeletedByName { get; set; } = string.Empty;

        public string DeletedByEmail { get; set; } = string.Empty;
    }
}