namespace SmartMall.API.DTOs.FoodDining
{
    public class FoodDiningDeletionRequest
    {
        public string DeletedByUserId { get; set; } = string.Empty;
        public string DeletedByName { get; set; } = string.Empty;
        public string DeletedByEmail { get; set; } = string.Empty;
    }
}
