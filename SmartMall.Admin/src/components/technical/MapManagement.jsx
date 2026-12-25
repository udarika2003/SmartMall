
import { useState } from "react";

// Import the same Ground Floor SVG used by Web Navigation
import groundFloorMap from "../../assets/maps/FLOOR_DEMARCATE_-_GROUND_FLOOR.svg";

import "./MapManagement.css";

// Use the same coordinate dimensions as Web Navigation and Kiosk
const GROUND_FLOOR = {
  width: 1058,
  height: 1346,
};

function MapManagement() {

  // Store the selected floor
  const [selectedFloor, setSelectedFloor] = useState("Ground Floor");

  // Control node placement mode
  const [placementMode, setPlacementMode] = useState(false);

  // Store the selected map coordinates
  const [selectedPoint, setSelectedPoint] = useState(null);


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

    // Convert browser coordinates into the 1058 x 1346 map coordinates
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

            // Clear previous selection when changing floors
            setSelectedPoint(null);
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

              // Enable or disable node placement
              onClick={() => {
                setPlacementMode((previous) => !previous);
                setSelectedPoint(null);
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

              {/* Use the same outer canvas dimensions as navigation */}
              <svg
                className="navigation-admin-map"
                viewBox={`0 0 ${GROUND_FLOOR.width} ${GROUND_FLOOR.height}`}
                preserveAspectRatio="xMidYMid meet"

                // Capture clicks on the map canvas
                onClick={handleMapClick}

                // Change cursor when placement mode is enabled
                style={{
                  cursor: placementMode ? "crosshair" : "default",
                }}
              >

                {/* Display the floor map using the same method as navigation */}
                <image
                  href={groundFloorMap}
                  x="0"
                  y="0"
                  width={GROUND_FLOOR.width}
                  height={GROUND_FLOOR.height}
                  preserveAspectRatio="xMidYMid meet"
                  pointerEvents="none"
                />


                {/* Display the temporary selected node marker */}
                {selectedPoint && (
                  <circle
                    cx={selectedPoint.x}
                    cy={selectedPoint.y}
                    r="10"
                    fill="red"
                    stroke="white"
                    strokeWidth="3"
                  />
                )}

              </svg>

            </div>

          </div>


          {/* Display selected coordinates */}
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

    </div>
  );
}

export default MapManagement;
