
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;

using SmartMall.API.DTOs.Map;
using SmartMall.API.Models;



namespace SmartMall.API.Controllers
{
    // Handles internal map management requests
    // forwarded from the Admin Backend.
    [ApiController]
    [Route("internal/admin/map")]
    public class InternalAdminMapController : ControllerBase
    {
        private readonly AppDbContext _context;

        // Inject the Main SmartMall database context.
        public InternalAdminMapController(AppDbContext context)
        {
            _context = context;
        }

        // GET: internal/admin/map/nodes
        // Retrieves existing map nodes from the database.
        [HttpGet("nodes")]
        public async Task<IActionResult> GetMapNodes()
        {
            // Retrieve map nodes without tracking database changes.
            var nodes = await _context.MapNodes
                .AsNoTracking()
                .Select(node => new
                {
                    node.Id,
                    node.Name,
                    node.X,
                    node.Y,
                    node.FloorId
                })
                .ToListAsync();

            // Return the existing map node information.
            return Ok(nodes);
        }

        // POST: internal/admin/map/nodes
        // Creates a new map node in the database.
        [HttpPost("nodes")]
        public async Task<IActionResult> CreateMapNode(
            [FromBody] CreateMapNodeRequest request)
        {
            // Validate the node name.
            if (string.IsNullOrWhiteSpace(request.Name))
            {
                return BadRequest(new
                {
                    message = "Node name is required."
                });
            }

            // Validate map coordinates.
            if (!double.IsFinite(request.X) ||
                !double.IsFinite(request.Y) ||
                request.X < 0 ||
                request.X > 1058 ||
                request.Y < 0 ||
                request.Y > 1346)
            {
                return BadRequest(new
                {
                    message = "Invalid map coordinates."
                });
            }

            // Check whether the selected floor exists.
            var floorExists = await _context.Floors
                .AnyAsync(floor => floor.Id == request.FloorId);

            if (!floorExists)
            {
                return BadRequest(new
                {
                    message = "Selected floor does not exist."
                });
            }

            // Create a new MapNode object.
            var newNode = new MapNode
            {
                Name = request.Name.Trim(),
                X = request.X,
                Y = request.Y,
                FloorId = request.FloorId
            };

            // Add the new node to the database context.
            _context.MapNodes.Add(newNode);

            // Save the new node to Supabase PostgreSQL.
            await _context.SaveChangesAsync();

            // Return the newly created node.
            return CreatedAtAction(
                nameof(GetMapNodes),
                new { id = newNode.Id },
                new
                {
                    newNode.Id,
                    newNode.Name,
                    newNode.X,
                    newNode.Y,
                    newNode.FloorId
                });
        }

        // PUT: internal/admin/map/nodes/{id}
        // Updates an existing map node.
        [HttpPut("nodes/{id}")]
        public async Task<IActionResult> UpdateMapNode(
            int id,
            [FromBody] UpdateMapNodeRequest request)
        {
            // Validate the node name.
            if (string.IsNullOrWhiteSpace(request.Name))
            {
                return BadRequest(new
                {
                    message = "Node name is required."
                });
            }

            // Validate map coordinates.
            if (!double.IsFinite(request.X) ||
                !double.IsFinite(request.Y) ||
                request.X < 0 || request.X > 1058 ||
                request.Y < 0 || request.Y > 1346)
            {
                return BadRequest(new
                {
                    message = "Invalid map coordinates."
                });
            }

            // Find the existing node in the database.
            var existingNode = await _context.MapNodes
                .FirstOrDefaultAsync(node => node.Id == id);

            // Check whether the node exists.
            if (existingNode == null)
            {
                return NotFound(new
                {
                    message = "Map node not found."
                });
            }

            // Update the existing node information.
            existingNode.Name = request.Name.Trim();
            existingNode.X = request.X;
            existingNode.Y = request.Y;

            // Save changes to the database.
            await _context.SaveChangesAsync();

            // Return the updated node information.
            return Ok(new
            {
                existingNode.Id,
                existingNode.Name,
                existingNode.X,
                existingNode.Y,
                existingNode.FloorId
            });
        }

        // DELETE: internal/admin/map/nodes/{id}
        // Deletes an existing map node if it has no connected edges.
        [HttpDelete("nodes/{id}")]
        public async Task<IActionResult> DeleteMapNode(int id)
        {
            // Find the node that needs to be deleted.
            var existingNode = await _context.MapNodes
                .FirstOrDefaultAsync(node => node.Id == id);

            // Check whether the requested node exists.
            if (existingNode == null)
            {
                return NotFound(new
                {
                    message = "Map node not found."
                });
            }

            // Check whether this node is connected to any map edges.
            var hasConnectedEdges = await _context.MapEdges
                .AnyAsync(edge =>
                    edge.StartNodeId == id ||
                    edge.EndNodeId == id);

            // Prevent deletion if connected edges exist.
            if (hasConnectedEdges)
            {
                return Conflict(new
                {
                    message = "This node cannot be deleted because it is connected to existing map edges. Remove its connected edges first."
                });
            }

            // Remove the node from the database.
            _context.MapNodes.Remove(existingNode);

            // Save the deletion.
            await _context.SaveChangesAsync();

            // Return a success response.
            return Ok(new
            {
                message = "Map node deleted successfully."
            });
        }


        /*--------------------------------------
                Map Edges
        --------------------------------------*/


        // GET: internal/admin/map/edges
        // Retrieves existing map edges from the database.
        [HttpGet("edges")]
        public async Task<IActionResult> GetMapEdges()
        {
            // Retrieve existing edges without tracking database changes.
            var edges = await _context.MapEdges
                .AsNoTracking()
                .Select(edge => new
                {
                    edge.Id,
                    edge.StartNodeId,
                    edge.EndNodeId,
                    edge.Distance
                })
                .ToListAsync();

            // Return all existing map edges.
            return Ok(edges);
        }

    }
}
