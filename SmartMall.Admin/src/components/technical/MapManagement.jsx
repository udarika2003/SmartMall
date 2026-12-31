
import { useEffect, useState } from "react";
import {
  getMapNodes,
  createMapNode,
  updateMapNode,
  deleteMapNode,
  getMapEdges
} from "../../services/mapService";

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

  // Store the name entered for the new node
  const [nodeName, setNodeName] = useState("");

  // Track whether a node is currently being saved
  const [savingNode, setSavingNode] = useState(false);

  // Control whether the selected node is being edited
  const [editMode, setEditMode] = useState(false);

  // Store the updated node information
  const [editNodeData, setEditNodeData] = useState({
    name: "",
    x: "",
    y: ""
  });

  // Track the update request status
  const [updatingNode, setUpdatingNode] = useState(false);

  // Track the delete request status
  const [deletingNode, setDeletingNode] = useState(false);

  // Store all existing map edges
  const [mapEdges, setMapEdges] = useState([]);

  // Track edge loading status
  const [edgeLoading, setEdgeLoading] = useState(true);

  // Store edge loading errors separately
  const [edgeError, setEdgeError] = useState("");

  // Control visibility of map nodes
  const [showNodes, setShowNodes] = useState(true);

  // Control visibility of map edges
  const [showEdges, setShowEdges] = useState(true);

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


  // Fetch existing map edges when the component loads
  useEffect(() => {

    const fetchMapEdges = async () => {
      try {
        setEdgeLoading(true);
        setEdgeError("");

        // Retrieve existing edges from the Admin API
        const response = await getMapEdges();

        // Store the retrieved edges
        setMapEdges(response.data);

      } catch (error) {
        console.error("Error fetching map edges:", error);

        setEdgeError(
          "Failed to load map edges. Please check the API connection."
        );

      } finally {
        setEdgeLoading(false);
      }
    };

    fetchMapEdges();

  }, []);

  // Get nodes belonging to the Ground Floor
  const groundFloorNodes = mapNodes.filter(
    (node) => Number(node.floorId) === GROUND_FLOOR_ID
  );

  // Get edges connecting Ground Floor nodes only
  const groundFloorEdges = mapEdges.filter((edge) => {

    const startNode = groundFloorNodes.find(
      (node) => node.id === edge.startNodeId
    );

    const endNode = groundFloorNodes.find(
      (node) => node.id === edge.endNodeId
    );

    // Display an edge only when both nodes belong to Ground Floor
    return startNode && endNode;
  });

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
    setNodeName("");
    setError("");
  };

  // Save a new map node to the database
const handleSaveNode = async () => {

  // Validate the node name
  if (!nodeName.trim()) {
    setError("Please enter a node name.");
    return;
  }

  // A map position must be selected first
  if (!selectedPoint) {
    setError("Please select a position on the map.");
    return;
  }

  try {
    setSavingNode(true);
    setError("");

    // Prepare the data required by the API
    const nodeData = {
      name: nodeName.trim(),
      x: selectedPoint.x,
      y: selectedPoint.y,
      floorId: GROUND_FLOOR_ID
    };

    // Send the new node to the Admin API
    const response = await createMapNode(nodeData);

    // Add the newly created node to the existing list
    setMapNodes((previousNodes) => [
      ...previousNodes,
      response.data
    ]);

    // Clear the temporary form and selection
    setNodeName("");
    setSelectedPoint(null);
    setPlacementMode(false);

    alert("Map node created successfully!");

  } catch (error) {
    console.error("Error creating map node:", error);

    setError(
      error.response?.data?.message ||
      "Failed to create map node. Please try again."
    );

  } finally {
    setSavingNode(false);
  }
};

// Enable editing for the selected node
const handleEditNode = () => {

  if (!selectedNode) return;

  // Load existing node details into the edit form
  setEditNodeData({
    name: selectedNode.name,
    x: selectedNode.x,
    y: selectedNode.y
  });

  setEditMode(true);
  setError("");
};


// Update the selected node in the database
const handleUpdateNode = async () => {

  if (!selectedNode) return;

  // Validate node name
  if (!editNodeData.name.trim()) {
    setError("Node name is required.");
    return;
  }

  // Validate coordinates
  const x = Number(editNodeData.x);
  const y = Number(editNodeData.y);

  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    x < 0 || x > GROUND_FLOOR.width ||
    y < 0 || y > GROUND_FLOOR.height
  ) {
    setError("Please enter valid map coordinates.");
    return;
  }

  try {
    setUpdatingNode(true);
    setError("");

    // Prepare updated node information
    const nodeData = {
      name: editNodeData.name.trim(),
      x,
      y
    };

    // Send update request to the Admin API
    const response = await updateMapNode(
      selectedNode.id,
      nodeData
    );

    // Update the node in the frontend state
    setMapNodes((previousNodes) =>
      previousNodes.map((node) =>
        node.id === selectedNode.id
          ? response.data
          : node
      )
    );

    // Update selected node details
    setSelectedNode(response.data);

    setEditMode(false);

    alert("Map node updated successfully!");

  } catch (error) {
    console.error("Error updating map node:", error);

    setError(
      error.response?.data?.message ||
      "Failed to update map node."
    );

  } finally {
    setUpdatingNode(false);
  }
};

// Delete the selected map node
const handleDeleteNode = async () => {

  // Check whether a node is selected
  if (!selectedNode) return;

  // Ask for confirmation before deleting
  const confirmed = window.confirm(
    `Are you sure you want to delete "${selectedNode.name}"?`
  );

  if (!confirmed) return;

  try {
    setDeletingNode(true);
    setError("");

    // Send delete request to the Admin API
    await deleteMapNode(selectedNode.id);

    // Remove the deleted node from frontend state
    setMapNodes((previousNodes) =>
      previousNodes.filter(
        (node) => node.id !== selectedNode.id
      )
    );

    // Clear selected node details
    setSelectedNode(null);

    setEditMode(false);

    alert("Map node deleted successfully!");

  } catch (error) {
    console.error("Error deleting map node:", error);

    setError(
      error.response?.data?.message ||
      "Failed to delete map node. Please try again."
    );

  } finally {
    setDeletingNode(false);
  }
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

        {/* Map display controls */}
        <div className="map-display-controls">

          <button
            onClick={() => setShowNodes((previous) => !previous)}
          >
            {showNodes ? "Hide Nodes" : "Show Nodes"}
          </button>

          <button
            onClick={() => setShowEdges((previous) => !previous)}
          >
            {showEdges ? "Hide Edges" : "Show Edges"}
          </button>

        </div>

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

                {/* Display existing Ground Floor edges */}
                {showEdges &&
                  !edgeLoading &&
                  groundFloorEdges.map((edge) => {

                    // Find the starting node
                    const startNode = groundFloorNodes.find(
                      (node) => node.id === edge.startNodeId
                    );

                    // Find the ending node
                    const endNode = groundFloorNodes.find(
                      (node) => node.id === edge.endNodeId
                    );

                    // Skip invalid connections
                    if (!startNode || !endNode) return null;

                    return (
                      <line
                        key={edge.id}
                        x1={startNode.x}
                        y1={startNode.y}
                        x2={endNode.x}
                        y2={endNode.y}
                        stroke="#16a34a"
                        strokeWidth="4"
                        strokeLinecap="round"
                        pointerEvents="none"
                      />
                    );
                  })}

                  {/* Display existing Ground Floor nodes */}
                  {showNodes &&
                    !loading &&
                    !error &&
                    groundFloorNodes.map((node) => (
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

              <h3>
                {editMode ? "Edit Map Node" : "Selected Node Details"}
              </h3>

              <p>
                <strong>Node ID:</strong> {selectedNode.id}
              </p>

              {editMode ? (
                <>
                  {/* Edit node name */}
                  <div>
                    <label>Node Name:</label>

                    <input
                      type="text"
                      value={editNodeData.name}
                      onChange={(e) =>
                        setEditNodeData({
                          ...editNodeData,
                          name: e.target.value
                        })
                      }
                    />
                  </div>

                  {/* Edit X coordinate */}
                  <div>
                    <label>X Coordinate:</label>

                    <input
                      type="number"
                      min="0"
                      max={GROUND_FLOOR.width}
                      value={editNodeData.x}
                      onChange={(e) =>
                        setEditNodeData({
                          ...editNodeData,
                          x: e.target.value
                        })
                      }
                    />
                  </div>

                  {/* Edit Y coordinate */}
                  <div>
                    <label>Y Coordinate:</label>

                    <input
                      type="number"
                      min="0"
                      max={GROUND_FLOOR.height}
                      value={editNodeData.y}
                      onChange={(e) =>
                        setEditNodeData({
                          ...editNodeData,
                          y: e.target.value
                        })
                      }
                    />
                  </div>

                  <button
                    onClick={handleUpdateNode}
                    disabled={updatingNode}
                  >
                    {updatingNode ? "Updating..." : "Save Changes"}
                  </button>

                  <button
                    onClick={() => {
                      setEditMode(false);
                      setError("");
                    }}
                    disabled={updatingNode}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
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
                    onClick={handleEditNode}
                  >
                    Edit Node
                  </button>

                  <button
                    onClick={handleDeleteNode}
                    disabled={deletingNode || updatingNode}
                    className="delete-node-button"
                  >
                    {deletingNode ? "Deleting..." : "Delete Node"}
                  </button>

                  <button
                    onClick={() => setSelectedNode(null)}
                  >
                    Clear Selection
                  </button>
                </>
              )}

            </div>
          )}
          {/* Add new map node form */}
          {selectedPoint && (
            <div className="coordinates-panel">

              <h3>Add New Map Node</h3>

              {/* Display selected map coordinates */}
              <p>
                X Coordinate: {selectedPoint.x}
              </p>

              <p>
                Y Coordinate: {selectedPoint.y}
              </p>

              {/* Enter the node name */}
              <div>
                <label htmlFor="node-name">
                  Node Name:
                </label>

                <input
                  id="node-name"
                  type="text"
                  value={nodeName}
                  onChange={(e) => setNodeName(e.target.value)}
                  placeholder="Enter node name"
                />
              </div>

              {/* Save the new node */}
              <button
                onClick={handleSaveNode}
                disabled={savingNode}
              >
                {savingNode ? "Saving..." : "Save Node"}
              </button>

              

              {/* Cancel node creation */}
              <button
                onClick={() => {
                  setSelectedPoint(null);
                  setNodeName("");
                  setError("");
                }}
                disabled={savingNode}
              >
                Cancel
              </button>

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

                          setEditMode(false);
                          setError("");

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

      {/* Existing Map Edges List */}
      <div className="map-nodes-list">

        <h3>Existing Map Edges</h3>

        {edgeLoading && (
          <p>Loading map edges...</p>
        )}

        {edgeError && (
          <p className="error-message">{edgeError}</p>
        )}

        {!edgeLoading && !edgeError && (
          <>
            <p>
              Total Edges: <strong>{mapEdges.length}</strong>
            </p>

            <p>
              Ground Floor Edges:{" "}
              <strong>{groundFloorEdges.length}</strong>
            </p>

            {groundFloorEdges.length === 0 ? (
              <p>No map edges found for Ground Floor.</p>
            ) : (
              <div className="map-nodes-table-wrapper">

                <table className="map-nodes-table">

                  <thead>
                    <tr>
                      <th>Edge ID</th>
                      <th>Start Node</th>
                      <th>End Node</th>
                      <th>Distance</th>
                    </tr>
                  </thead>

                  <tbody>
                    {groundFloorEdges.map((edge) => {

                      const startNode = groundFloorNodes.find(
                        (node) => node.id === edge.startNodeId
                      );

                      const endNode = groundFloorNodes.find(
                        (node) => node.id === edge.endNodeId
                      );

                      return (
                        <tr key={edge.id}>
                          <td>{edge.id}</td>
                          <td>{startNode?.name}</td>
                          <td>{endNode?.name}</td>
                          <td>{edge.distance ?? "N/A"}</td>
                        </tr>
                      );
                    })}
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
