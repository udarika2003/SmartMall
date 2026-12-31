
namespace SmartMall.Admin.API.DTOs.Map
{
    // Data required to create or update a map edge.
    public class MapEdgeRequest
    {
        public int StartNodeId { get; set; }

        public int EndNodeId { get; set; }

        public double? Distance { get; set; }
    }
}
