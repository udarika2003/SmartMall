

namespace SmartMall.API.DTOs.Map
{
    // Defines the data required to create a new map node.
    public class CreateMapNodeRequest
    {
        // Name of the navigation point.
        public string Name { get; set; } = string.Empty;

        // Horizontal position on the floor map.
        public double X { get; set; }

        // Vertical position on the floor map.
        public double Y { get; set; }

        // ID of the floor where this node belongs.
        public int FloorId { get; set; }
    }
}
