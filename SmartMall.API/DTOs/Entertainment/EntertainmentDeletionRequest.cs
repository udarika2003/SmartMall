namespace SmartMall.API.DTOs.Entertainment
{
    public class EntertainmentDeletionRequest
    {
        public string DeletedByUserId { get; set; } = string.Empty;
        public string DeletedByName { get; set; } = string.Empty;
        public string DeletedByEmail { get; set; } = string.Empty;
    }
}