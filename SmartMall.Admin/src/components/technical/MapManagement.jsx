
import { useEffect, useState } from "react";
import {
  getMapNodes,
  createMapNode,
  updateMapNode,
  deleteMapNode,
  getMapEdges,
  createMapEdge,
  updateMapEdge,
  deleteMapEdge
} from "../../services/mapService";

// Import the floor maps used by indoor navigation
import groundFloorMap from "../../assets/maps/FLOOR_DEMARCATE_-_GROUND_FLOOR.svg";
import firstFloorMap from "../../assets/maps/FLOOR_DEMARCATE_-_FIRST_FLOOR.svg";

import "./MapManagement.css";

// Keep each floor's database ID, SVG dimensions, and map image together.
// These dimensions must match the corresponding SVG viewBox.
const FLOOR_CONFIG = {
  "Ground Floor": {
    id: 1,
    width: 1058,
    height: 1346,
    image: groundFloorMap,
  },
  "First Floor": {
    id: 2,
    width: 1047,
    height: 1390,
    image: firstFloorMap,
  },
};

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

  // Select which management section appears below the map
  const [activeMapSection, setActiveMapSection] = useState("nodes");


  // Store the selected edge for editing
  const [selectedEdge, setSelectedEdge] = useState(null);

  // Store the edge form information
  const [edgeFormData, setEdgeFormData] = useState({
    startNodeId: "",
    endNodeId: "",
    distance: ""
  });

  // Control whether the edge form is visible
  const [showEdgeForm, setShowEdgeForm] = useState(false);

  // Track edge save/update loading status
  const [savingEdge, setSavingEdge] = useState(false);

  // Track edge deletion status
  const [deletingEdge, setDeletingEdge] = useState(false);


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

  // Get the configuration for the currently selected floor.
  const currentFloor = FLOOR_CONFIG[selectedFloor];

  // Show only nodes belonging to the currently selected floor.
  const currentFloorNodes = currentFloor
    ? mapNodes.filter((node) => Number(node.floorId) === currentFloor.id)
    : [];

  // Show only edges whose start and end nodes are both on this floor.
  const currentFloorEdges = mapEdges.filter((edge) => {
    const startNode = currentFloorNodes.find(
      (node) => Number(node.id) === Number(edge.startNodeId)
    );
    const endNode = currentFloorNodes.find(
      (node) => Number(node.id) === Number(edge.endNodeId)
    );
    return Boolean(startNode && endNode);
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
      svgPoint.x > currentFloor.width ||
      svgPoint.y < 0 ||
      svgPoint.y > currentFloor.height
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
      floorId: currentFloor.id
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
    x < 0 || x > currentFloor.width ||
    y < 0 || y > currentFloor.height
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


  // Refresh existing edges after an operation
  const refreshMapEdges = async () => {
    const response = await getMapEdges();
    setMapEdges(response.data);
  };


  // Open the form to create a new edge
  const handleAddEdge = () => {
    setSelectedEdge(null);

    setEdgeFormData({
      startNodeId: "",
      endNodeId: "",
      distance: ""
    });

    setShowEdgeForm(true);
    setEdgeError("");
  };


  // Open the form to update an existing edge
  const handleEditEdge = (edge) => {
    setSelectedEdge(edge);

    setEdgeFormData({
      startNodeId: String(edge.startNodeId),
      endNodeId: String(edge.endNodeId),
      distance: edge.distance ?? ""
    });

    setShowEdgeForm(true);
    setEdgeError("");
  };


  // Create or update a map edge
  const handleSaveEdge = async () => {

    const startNodeId = Number(edgeFormData.startNodeId);
    const endNodeId = Number(edgeFormData.endNodeId);

    // Validate node selections
    if (!startNodeId || !endNodeId) {
      setEdgeError("Please select both Start Node and End Node.");
      return;
    }

    if (startNodeId === endNodeId) {
      setEdgeError("Start Node and End Node cannot be the same.");
      return;
    }

    // Validate distance if entered
    const distance =
      edgeFormData.distance === ""
        ? null
        : Number(edgeFormData.distance);

    if (
      distance !== null &&
      (!Number.isFinite(distance) || distance <= 0)
    ) {
      setEdgeError("Please enter a valid positive distance.");
      return;
    }

    // Prepare the data for the API
    const edgeData = {
      startNodeId,
      endNodeId,
      distance
    };

    try {
      setSavingEdge(true);
      setEdgeError("");

      if (selectedEdge) {

        // Update an existing edge
        await updateMapEdge(selectedEdge.id, edgeData);

        alert("Map edge updated successfully!");

      } else {

        // Create a new edge
        await createMapEdge(edgeData);

        alert("Map edge created successfully!");
      }

      // Refresh the edge list and map display
      await refreshMapEdges();

      // Clear the form
      setShowEdgeForm(false);
      setSelectedEdge(null);

    } catch (error) {
      console.error("Error saving map edge:", error);

      setEdgeError(
        error.response?.data?.message ||
        "Failed to save map edge. Please try again."
      );

    } finally {
      setSavingEdge(false);
    }
  };


  // Delete an existing map edge
  const handleDeleteEdge = async (edge) => {

    const confirmed = window.confirm(
      `Are you sure you want to delete Edge ${edge.id}?`
    );

    if (!confirmed) return;

    try {
      setDeletingEdge(true);
      setEdgeError("");

      // Send delete request to the Admin API
      await deleteMapEdge(edge.id);

      // Remove the deleted edge from frontend state
      setMapEdges((previousEdges) =>
        previousEdges.filter(
          (item) => item.id !== edge.id
        )
      );

      if (selectedEdge?.id === edge.id) {
        setSelectedEdge(null);
        setShowEdgeForm(false);
      }

      alert("Map edge deleted successfully!");

    } catch (error) {
      console.error("Error deleting map edge:", error);

      setEdgeError(
        error.response?.data?.message ||
        "Failed to delete map edge."
      );

    } finally {
      setDeletingEdge(false);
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
            setActiveMapSection("nodes");
          }}
        >
          <option value="Ground Floor">Ground Floor</option>
          <option value="First Floor">First Floor</option>
          <option value="Second Floor">Second Floor</option>
        </select>

      </div>

      {/* Selected floor map */}
      {currentFloor && (
        <>
          {/* Map display controls stay above the map */}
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


          {/* Map stays visible for both management tabs */}
          {/* Map container */}
          <div className="floor-map-container">

            <h3>{selectedFloor} Map</h3>

            <div className="map-image-wrapper">

              <svg
                className="navigation-admin-map"
                viewBox={`0 0 ${currentFloor.width} ${currentFloor.height}`}
                preserveAspectRatio="xMidYMid meet"
                onClick={handleMapClick}
                style={{
                  cursor: placementMode ? "crosshair" : "default",
                }}
              >

                {/* Display the floor map */}
                <image
                  href={currentFloor.image}
                  x="0"
                  y="0"
                  width={currentFloor.width}
                  height={currentFloor.height}
                  preserveAspectRatio="xMidYMid meet"
                  pointerEvents="none"
                />

                {/* Display existing Ground Floor edges */}
                {showEdges &&
                  !edgeLoading &&
                  currentFloorEdges.map((edge) => {

                    // Find the starting node
                    const startNode = currentFloorNodes.find(
                      (node) => node.id === edge.startNodeId
                    );

                    // Find the ending node
                    const endNode = currentFloorNodes.find(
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
                    currentFloorNodes.map((node) => (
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


          {/* Switch between node and edge management */}
          <div className="map-management-tabs">
            <button
              type="button"
              className={activeMapSection === "nodes" ? "active" : ""}
              onClick={() => setActiveMapSection("nodes")}
            >
              Map Nodes
            </button>
            <button
              type="button"
              className={activeMapSection === "edges" ? "active" : ""}
              onClick={() => setActiveMapSection("edges")}
            >
              Map Edges
            </button>
          </div>

          {/* Node management content */}
          {activeMapSection === "nodes" && (
            <div className="map-section-content">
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
                      max={currentFloor.width}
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
                      max={currentFloor.height}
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
          {/* Display all nodes from every floor */}
          <p>
              Total Nodes: <strong>{mapNodes.length}</strong>
          </p>

          {/* Display only nodes belonging to the selected floor */}
          <p>
              {selectedFloor} Nodes:{" "}
              <strong>{currentFloorNodes.length}</strong>
          </p>

            {currentFloorNodes.length === 0 ? (
              <p>No map nodes found for {selectedFloor}.</p>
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
                    {currentFloorNodes.map((node) => (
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

                          // Keep the selected floor aligned with the selected node.
                          const nodeFloor = Object.entries(FLOOR_CONFIG).find(
                            ([, config]) => config.id === Number(node.floorId)
                          );
                          if (nodeFloor) setSelectedFloor(nodeFloor[0]);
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
          )}

          {/* Edge management content */}
          {activeMapSection === "edges" && (
            <div className="map-section-content">
      {/* Map Edge Management */}
      <div className="map-nodes-list">

        <div className="edge-management-header">
          <div>
            <h3>Map Edge Management</h3>
            <p>Manage connections between navigation nodes.</p>
          </div>

          <button
            onClick={handleAddEdge}
            disabled={currentFloorNodes.length < 2}
          >
            + Add New Edge
          </button>
        </div>

        {/* Edge form */}
        {showEdgeForm && (
          <div className="edge-form">

            <h3>
              {selectedEdge ? "Update Map Edge" : "Add New Map Edge"}
            </h3>

            {/* Select Start Node */}
            <div>
              <label>Start Node:</label>

              <select
                value={edgeFormData.startNodeId}
                onChange={(e) =>
                  setEdgeFormData({
                    ...edgeFormData,
                    startNodeId: e.target.value
                  })
                }
              >
                <option value="">Select Start Node</option>

                {currentFloorNodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.name} (ID: {node.id})
                  </option>
                ))}
              </select>
            </div>

            {/* Select End Node */}
            <div>
              <label>End Node:</label>

              <select
                value={edgeFormData.endNodeId}
                onChange={(e) =>
                  setEdgeFormData({
                    ...edgeFormData,
                    endNodeId: e.target.value
                  })
                }
              >
                <option value="">Select End Node</option>

                {currentFloorNodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.name} (ID: {node.id})
                  </option>
                ))}
              </select>
            </div>

            {/* Enter Distance */}
            <div>
              <label>Distance (optional):</label>

              <input
                type="number"
                min="0.01"
                step="any"
                value={edgeFormData.distance}
                onChange={(e) =>
                  setEdgeFormData({
                    ...edgeFormData,
                    distance: e.target.value
                  })
                }
                placeholder="Enter distance"
              />
            </div>

            {edgeError && (
              <p className="error-message">{edgeError}</p>
            )}

            {/* Save or Update */}
            <button
              onClick={handleSaveEdge}
              disabled={savingEdge}
            >
              {savingEdge
                ? "Saving..."
                : selectedEdge
                  ? "Update Edge"
                  : "Save Edge"}
            </button>

            {/* Cancel */}
            <button
              onClick={() => {
                setShowEdgeForm(false);
                setSelectedEdge(null);
                setEdgeError("");
              }}
              disabled={savingEdge}
            >
              Cancel
            </button>

          </div>
        )}

        {/* Edge loading */}
        {edgeLoading && (
          <p>Loading map edges...</p>
        )}

        {edgeError && !showEdgeForm && (
          <p className="error-message">{edgeError}</p>
        )}

        {/* Existing edges table */}
        {!edgeLoading && !edgeError && (
          <>
            <p>
              Total Edges: <strong>{mapEdges.length}</strong>
            </p>

            <p>
                {selectedFloor} Edges:{" "}
                <strong>{currentFloorEdges.length}</strong>
            </p>

            {currentFloorEdges.length === 0 ? (
              <p>No map edges found for {selectedFloor}.</p>
            ) : (
              <div className="map-nodes-table-wrapper">

                <table className="map-nodes-table">

                  <thead>
                    <tr>
                      <th>Edge ID</th>
                      <th>Start Node</th>
                      <th>End Node</th>
                      <th>Distance</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {currentFloorEdges.map((edge) => {

                      const startNode = currentFloorNodes.find(
                        (node) => node.id === edge.startNodeId
                      );

                      const endNode = currentFloorNodes.find(
                        (node) => node.id === edge.endNodeId
                      );

                      return (
                        <tr key={edge.id}>

                          <td>{edge.id}</td>

                          <td>{startNode?.name || "Unknown"}</td>

                          <td>{endNode?.name || "Unknown"}</td>

                          <td>{edge.distance ?? "N/A"}</td>

                          <td>
                            <button
                              onClick={() => handleEditEdge(edge)}
                            >
                              Edit
                            </button>

                            <button
                              onClick={() => handleDeleteEdge(edge)}
                              disabled={deletingEdge}
                              className="delete-node-button"
                            >
                              Delete
                            </button>
                          </td>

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
          )}
        </>
      )}

      {/* Other floors will be implemented later */}
      {!currentFloor && (
        <p className="map-message">
          Map for {selectedFloor} will be added later.
        </p>
      )}


      

    </div>
  );
}

export default MapManagement;
