
namespace SmartMall.Admin.API.DTOs.Map
{
    // Data required when creating a new map node.
    public class CreateMapNodeRequest
    {
        public string Name { get; set; } = string.Empty;

        public double X { get; set; }

        public double Y { get; set; }

        public int FloorId { get; set; }
    }
}
