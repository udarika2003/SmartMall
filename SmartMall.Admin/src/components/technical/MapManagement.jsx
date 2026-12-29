
import { useEffect, useState } from "react";
import { getMapNodes } from "../../services/mapService";

// Import the same Ground Floor SVG used by Web Navigation
import groundFloorMap from "../../assets/maps/FLOOR_DEMARCATE_-_GROUND_FLOOR.svg";

import "./MapManagement.css";

// Use the same coordinate dimensions as Web Navigation and Kiosk
const GROUND_FLOOR = {
  width: 1058,
  height: 1346,
};

// Ground Floor database ID
// Confirm this ID using your Floors table
const GROUND_FLOOR_ID = 1;

function MapManagement() {

  // Store the selected floor
  const [selectedFloor, setSelectedFloor] = useState("Ground Floor");

  // Control node placement mode
  const [placementMode, setPlacementMode] = useState(false);

  // Store the selected map coordinates
  const [selectedPoint, setSelectedPoint] = useState(null);

  // Store all existing map nodes from the database
  const [mapNodes, setMapNodes] = useState([]);

  // Track loading status
  const [loading, setLoading] = useState(true);

  // Store API error messages
  const [error, setError] = useState("");

  // Store the node selected by the user
  const [selectedNode, setSelectedNode] = useState(null);

  // Fetch existing map nodes when the component loads
  useEffect(() => {
    const fetchMapNodes = async () => {
      try {
        setLoading(true);
        setError("");

        // Call the Admin Backend API
        const response = await getMapNodes();

        // Store the nodes received from the database
        setMapNodes(response.data);
      } catch (error) {
        console.error("Error fetching map nodes:", error);

        setError(
          "Failed to load map nodes. Please check the API connection."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMapNodes();
  }, []);

  // Get nodes belonging to the Ground Floor
  const groundFloorNodes = mapNodes.filter(
    (node) => Number(node.floorId) === GROUND_FLOOR_ID
  );

  // Capture clicks using the same coordinate system as navigation
  const handleMapClick = (event) => {

    // Do nothing if placement mode is disabled
    if (!placementMode) return;

    // Get the outer SVG map canvas
    const svg = event.currentTarget;

    // Create a point using the browser click position
    const point = svg.createSVGPoint();

    point.x = event.clientX;
    point.y = event.clientY;

    // Convert browser coordinates into map coordinates
    const svgPoint = point.matrixTransform(
      svg.getScreenCTM().inverse()
    );

    // Ignore clicks outside the map canvas
    if (
      svgPoint.x < 0 ||
      svgPoint.x > GROUND_FLOOR.width ||
      svgPoint.y < 0 ||
      svgPoint.y > GROUND_FLOOR.height
    ) {
      return;
    }

    // Save coordinates using the same integer rounding as the kiosk
    setSelectedPoint({
      x: Math.round(svgPoint.x),
      y: Math.round(svgPoint.y),
    });

    // Clear previously selected database node
    setSelectedNode(null);
  };

  // Handle existing node selection
  const handleNodeClick = (event, node) => {

    // Prevent the parent SVG click handler
    event.stopPropagation();

    // Select the clicked database node
    setSelectedNode(node);

    // Disable temporary node placement
    setPlacementMode(false);

    // Clear temporary coordinate selection
    setSelectedPoint(null);
  };

  return (
    <div className="technical-section">

      {/* Page heading */}
      <h1 className="dashboard-title">Map Management</h1>

      <p className="dashboard-subtitle">
        Manage mall floor maps and indoor navigation data.
      </p>

      {/* Floor selection */}
      <div className="map-management-toolbar">

        <label htmlFor="floor-select">Select Floor:</label>

        <select
          id="floor-select"
          value={selectedFloor}
          onChange={(e) => {
            setSelectedFloor(e.target.value);

            // Clear previous selections when changing floors
            setSelectedPoint(null);
            setSelectedNode(null);
            setPlacementMode(false);
          }}
        >
          <option value="Ground Floor">Ground Floor</option>
          <option value="First Floor">First Floor</option>
          <option value="Second Floor">Second Floor</option>
        </select>

      </div>

      {/* Ground Floor map */}
      {selectedFloor === "Ground Floor" && (
        <>

          {/* Node placement controls */}
          <div className="map-controls">

            <button
              className="node-placement-button"
              onClick={() => {
                setPlacementMode((previous) => !previous);
                setSelectedPoint(null);
                setSelectedNode(null);
              }}
            >
              {placementMode
                ? "Disable Node Placement"
                : "Enable Node Placement"}
            </button>

            <span>
              {placementMode
                ? "Click on the map to select a node position."
                : "Enable placement mode to select a position."}
            </span>

          </div>

          {/* Map container */}
          <div className="floor-map-container">

            <h3>Ground Floor Map</h3>

            <div className="map-image-wrapper">

              <svg
                className="navigation-admin-map"
                viewBox={`0 0 ${GROUND_FLOOR.width} ${GROUND_FLOOR.height}`}
                preserveAspectRatio="xMidYMid meet"
                onClick={handleMapClick}
                style={{
                  cursor: placementMode ? "crosshair" : "default",
                }}
              >

                {/* Display the floor map */}
                <image
                  href={groundFloorMap}
                  x="0"
                  y="0"
                  width={GROUND_FLOOR.width}
                  height={GROUND_FLOOR.height}
                  preserveAspectRatio="xMidYMid meet"
                  pointerEvents="none"
                />

                {/* Display existing Ground Floor nodes */}
                {!loading && !error && groundFloorNodes.map((node) => (
                  <g
                    key={node.id}
                    onClick={(event) => handleNodeClick(event, node)}
                    style={{ cursor: "pointer" }}
                  >

                    {/* Larger invisible area makes small markers easier to click */}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="14"
                      fill="transparent"
                    />

                    {/* Visible node marker */}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={selectedNode?.id === node.id ? 10 : 6}
                      fill={
                        selectedNode?.id === node.id
                          ? "#f97316"
                          : "#2563eb"
                      }
                      stroke="white"
                      strokeWidth="2"
                      pointerEvents="none"
                    />

                  </g>
                ))}

                {/* Display temporary selected position */}
                {selectedPoint && (
                  <circle
                    cx={selectedPoint.x}
                    cy={selectedPoint.y}
                    r="10"
                    fill="red"
                    stroke="white"
                    strokeWidth="3"
                    pointerEvents="none"
                  />
                )}

              </svg>

            </div>

          </div>

          {/* Display selected node details */}
          {selectedNode && (
            <div className="selected-node-details">

              <h3>Selected Node Details</h3>

              <p>
                <strong>Node ID:</strong> {selectedNode.id}
              </p>

              <p>
                <strong>Node Name:</strong> {selectedNode.name}
              </p>

              <p>
                <strong>X Coordinate:</strong> {selectedNode.x}
              </p>

              <p>
                <strong>Y Coordinate:</strong> {selectedNode.y}
              </p>

              <p>
                <strong>Floor ID:</strong> {selectedNode.floorId}
              </p>

              <button
                onClick={() => setSelectedNode(null)}
              >
                Clear Selection
              </button>

            </div>
          )}

          {/* Display temporary selected coordinates */}
          {selectedPoint && (
            <div className="coordinates-panel">

              <h3>Selected Node Position</h3>

              <p>X Coordinate: {selectedPoint.x}</p>
              <p>Y Coordinate: {selectedPoint.y}</p>

            </div>
          )}

        </>
      )}

      {/* Other floors will be implemented later */}
      {selectedFloor !== "Ground Floor" && (
        <p className="map-message">
          Map for {selectedFloor} will be added later.
        </p>
      )}

      {/* Existing Map Nodes List */}
      <div className="map-nodes-list">

        <h3>Existing Map Nodes</h3>

        {loading && (
          <p>Loading map nodes...</p>
        )}

        {error && (
          <p className="error-message">{error}</p>
        )}

        {!loading && !error && (
          <>
            <p>
              Total Nodes: <strong>{mapNodes.length}</strong>
            </p>

            <p>
              Ground Floor Nodes:{" "}
              <strong>{groundFloorNodes.length}</strong>
            </p>

            {mapNodes.length === 0 ? (
              <p>No map nodes found.</p>
            ) : (
              <div className="map-nodes-table-wrapper">
                <table className="map-nodes-table">

                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Node Name</th>
                      <th>X Coordinate</th>
                      <th>Y Coordinate</th>
                      <th>Floor ID</th>
                    </tr>
                  </thead>

                  <tbody>
                    {mapNodes.map((node) => (
                      <tr
                        key={node.id}
                        onClick={() => {
                          // Select a node from the list
                          setSelectedNode(node);

                          // Clear temporary placement
                          setSelectedPoint(null);
                          setPlacementMode(false);

                          // Show its details only when it belongs to Ground Floor
                          if (
                            Number(node.floorId) === GROUND_FLOOR_ID
                          ) {
                            setSelectedFloor("Ground Floor");
                          }
                        }}
                        style={{ cursor: "pointer" }}
                      >
                        <td>{node.id}</td>
                        <td>{node.name}</td>
                        <td>{node.x}</td>
                        <td>{node.y}</td>
                        <td>{node.floorId}</td>
                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            )}
          </>
        )}

      </div>

    </div>
  );
}

export default MapManagement;
