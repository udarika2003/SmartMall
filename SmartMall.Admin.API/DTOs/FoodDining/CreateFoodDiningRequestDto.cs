namespace SmartMall.Admin.API.DTOs.FoodDining
{
    public class CreateFoodDiningRequestDto
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
        public string UnitNumber { get; set; } = string.Empty;

        public int FloorId { get; set; }
        public int CategoryId { get; set; }
        public int? MapNodeId { get; set; }

        public string OpenTime { get; set; } = string.Empty;
        public string CloseTime { get; set; } = string.Empty;
        public string HotlineNumber { get; set; } = string.Empty;
    }
}