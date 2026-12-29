
import api from './api'


// ===================================
// MAP NODE MANAGEMENT
// ===================================

// Get all existing map nodes
export const getMapNodes = () =>
  api.get('/technical/map-management/nodes')
