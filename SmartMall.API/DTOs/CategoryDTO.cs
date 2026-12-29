using System;
using System.Collections.Generic;
using System.Text;

namespace SmartMall.API.DTOs
{
    public class CategoryDTO
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string CategoryType { get; set; } = string.Empty;
    }
}
