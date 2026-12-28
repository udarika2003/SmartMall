using System;
using System.Collections.Generic;
using System.Text;

namespace SmartMall.API.Models
{
    public class EntertainmentModel
    {
        public int Id { get; set; }

        public string Name { get; set; } = string.Empty;

        // 1. Made nullable to prevent crashes when DB field is empty
        public string? ImageUrl { get; set; }

        // 2. Kept your original Open and Close times since the DB now supports them
        public string? OpenTime { get; set; }
        public string? CloseTime { get; set; }

        public string Hotline { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;

        public string? UnitNumber { get; set; }
        public int? FloorId { get; set; }
        public Floor? Floor { get; set; }

        public int? CategoryId { get; set; }
        public Category? Category { get; set; }

        public int? MapNodeId { get; set; }
        public MapNode? MapNode { get; set; }

        public bool IsDeleted { get; set; } = false;
    }
}