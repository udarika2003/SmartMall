namespace SmartMall.Admin.API.DTOs.Map
{
    // Contains updated information of an existing map node.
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
