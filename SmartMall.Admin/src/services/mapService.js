
import api from './api'


// ===================================
// MAP NODE MANAGEMENT
// ===================================

// Get all existing map nodes
export const getMapNodes = () =>
  api.get('/technical/map-management/nodes')

// Create a new map node
export const createMapNode = (nodeData) =>
    api.post('/technical/map-management/nodes', nodeData)

// Update an existing map node
export const updateMapNode = (id, nodeData) =>
    api.put(`/technical/map-management/nodes/${id}`, nodeData);

// Delete an existing map node
export const deleteMapNode = (id) =>
    api.delete(`/technical/map-management/nodes/${id}`);


// ===================================
// MAP EDGE MANAGEMENT
// ===================================

// Get all existing map edges
export const getMapEdges = () =>
    api.get('/technical/map-management/edges');


// Create a new map edge
export const createMapEdge = (edgeData) =>
    api.post('/technical/map-management/edges', edgeData);

// Update an existing map edge
export const updateMapEdge = (id, edgeData) =>
    api.put(`/technical/map-management/edges/${id}`, edgeData);

// Delete an existing map edge
export const deleteMapEdge = (id) =>
    api.delete(`/technical/map-management/edges/${id}`);
