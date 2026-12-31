namespace SmartMall.API.DTOs.Map
{
    // Contains the updated information of an existing map node.
    public class UpdateMapNodeRequest
    {
        // Updated node name
        public string Name { get; set; } = string.Empty;

        // Updated X coordinate
        public double X { get; set; }

        // Updated Y coordinate
        public double Y { get; set; }
    }
}