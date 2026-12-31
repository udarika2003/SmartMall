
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


        // POST: internal/admin/map/edges
        // Creates a new connection between two map nodes.
        [HttpPost("edges")]
        public async Task<IActionResult> CreateMapEdge(
            [FromBody] MapEdgeRequest request)
        {
            // Check whether both nodes are different.
            if (request.StartNodeId == request.EndNodeId)
            {
                return BadRequest(new
                {
                    message = "Start node and end node cannot be the same."
                });
            }

            // Validate the distance when provided.
            if (request.Distance.HasValue &&
                (!double.IsFinite(request.Distance.Value) ||
                 request.Distance.Value <= 0))
            {
                return BadRequest(new
                {
                    message = "Distance must be a positive number."
                });
            }

            // Check whether both selected nodes exist.
            var nodeIds = await _context.MapNodes
                .Where(node =>
                    node.Id == request.StartNodeId ||
                    node.Id == request.EndNodeId)
                .Select(node => node.Id)
                .ToListAsync();

            if (!nodeIds.Contains(request.StartNodeId) ||
                !nodeIds.Contains(request.EndNodeId))
            {
                return BadRequest(new
                {
                    message = "One or both selected map nodes do not exist."
                });
            }

            // Prevent duplicate connections in either direction.
            var duplicateExists = await _context.MapEdges
                .AnyAsync(edge =>
                    (edge.StartNodeId == request.StartNodeId &&
                     edge.EndNodeId == request.EndNodeId) ||
                    (edge.StartNodeId == request.EndNodeId &&
                     edge.EndNodeId == request.StartNodeId));

            if (duplicateExists)
            {
                return Conflict(new
                {
                    message = "This connection already exists."
                });
            }

            // Create the new edge.
            var newEdge = new MapEdge
            {
                StartNodeId = request.StartNodeId,
                EndNodeId = request.EndNodeId,
                Distance = request.Distance
            };

            _context.MapEdges.Add(newEdge);

            // Save the new edge in the database.
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Map edge created successfully.",
                newEdge.Id,
                newEdge.StartNodeId,
                newEdge.EndNodeId,
                newEdge.Distance
            });
        }


        // PUT: internal/admin/map/edges/{id}
        // Updates an existing map edge.
        [HttpPut("edges/{id}")]
        public async Task<IActionResult> UpdateMapEdge(
            int id,
            [FromBody] MapEdgeRequest request)
        {
            if (request.StartNodeId == request.EndNodeId)
            {
                return BadRequest(new
                {
                    message = "Start node and end node cannot be the same."
                });
            }

            if (request.Distance.HasValue &&
                (!double.IsFinite(request.Distance.Value) ||
                 request.Distance.Value <= 0))
            {
                return BadRequest(new
                {
                    message = "Distance must be a positive number."
                });
            }

            // Find the existing edge.
            var existingEdge = await _context.MapEdges
                .FirstOrDefaultAsync(edge => edge.Id == id);

            if (existingEdge == null)
            {
                return NotFound(new
                {
                    message = "Map edge not found."
                });
            }

            // Check whether both selected nodes exist.
            var nodeIds = await _context.MapNodes
                .Where(node =>
                    node.Id == request.StartNodeId ||
                    node.Id == request.EndNodeId)
                .Select(node => node.Id)
                .ToListAsync();

            if (!nodeIds.Contains(request.StartNodeId) ||
                !nodeIds.Contains(request.EndNodeId))
            {
                return BadRequest(new
                {
                    message = "One or both selected map nodes do not exist."
                });
            }

            // Check duplicate connections, excluding this edge.
            var duplicateExists = await _context.MapEdges
                .AnyAsync(edge =>
                    edge.Id != id &&
                    (
                        (edge.StartNodeId == request.StartNodeId &&
                         edge.EndNodeId == request.EndNodeId) ||
                        (edge.StartNodeId == request.EndNodeId &&
                         edge.EndNodeId == request.StartNodeId)
                    ));

            if (duplicateExists)
            {
                return Conflict(new
                {
                    message = "This connection already exists."
                });
            }

            // Update the existing edge.
            existingEdge.StartNodeId = request.StartNodeId;
            existingEdge.EndNodeId = request.EndNodeId;
            existingEdge.Distance = request.Distance;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Map edge updated successfully.",
                existingEdge.Id,
                existingEdge.StartNodeId,
                existingEdge.EndNodeId,
                existingEdge.Distance
            });
        }


        // DELETE: internal/admin/map/edges/{id}
        // Deletes an existing map edge.
        [HttpDelete("edges/{id}")]
        public async Task<IActionResult> DeleteMapEdge(int id)
        {
            // Find the edge that needs to be deleted.
            var existingEdge = await _context.MapEdges
                .FirstOrDefaultAsync(edge => edge.Id == id);

            if (existingEdge == null)
            {
                return NotFound(new
                {
                    message = "Map edge not found."
                });
            }

            // Delete the selected edge.
            _context.MapEdges.Remove(existingEdge);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Map edge deleted successfully."
            });
        }




    }
}
