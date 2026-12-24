
import api from './api'

// ===================================
// PARKING FLOOR MANAGEMENT
// ===================================

// Get all mall floors
export const getMallFloors = () =>
  api.get('/parking-management/mall-floors')

// Get all parking floors
export const getParkingFloors = () =>
  api.get('/parking-management/floors')

// Create parking floor
export const createParkingFloor = (data) =>
  api.post('/parking-management/floors', data)

// Update parking floor
export const updateParkingFloor = (id, data) =>
  api.put(`/parking-management/floors/${id}`, data)


// ===================================
// PARKING ZONE MANAGEMENT
// ===================================

// Get all parking zones
export const getParkingZones = () =>
  api.get('/parking-management/zones')

// Create parking zone
export const createParkingZone = (data) =>
  api.post('/parking-management/zones', data)

// Update parking zone
export const updateParkingZone = (id, data) =>
  api.put(`/parking-management/zones/${id}`, data)


// ===============================
// PARKING SLOT MANAGEMENT
// ===============================

export const getParkingSlots = () =>
    api.get('/parking-management/slots')

export const createParkingSlot = (data) =>
    api.post('/parking-management/slots', data)

export const updateParkingSlot = (id, data) =>
    api.put(`/parking-management/slots/${id}`, data)