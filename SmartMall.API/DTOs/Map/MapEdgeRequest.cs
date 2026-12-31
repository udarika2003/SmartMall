
namespace SmartMall.API.DTOs.Map
{
    // Data required to create or update a map edge.
    public class MapEdgeRequest
    {
        // Starting navigation node ID.
        public int StartNodeId { get; set; }

        // Ending navigation node ID.
        public int EndNodeId { get; set; }

        // Distance between the two nodes.
        public double? Distance { get; set; }
    }
}

