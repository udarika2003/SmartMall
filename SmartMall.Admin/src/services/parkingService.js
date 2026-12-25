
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



// =====================================================
// PARKING CAMERA MANAGEMENT
// =====================================================

export const getParkingCameras = () =>
  api.get('/parking-management/cameras')

export const createParkingCamera = (data) =>
  api.post('/parking-management/cameras', data)

export const updateParkingCamera = (id, data) =>
  api.put(`/parking-management/cameras/${id}`, data)

export const updateParkingCameraStatus = (id, data) =>
  api.put(`/parking-management/cameras/${id}/status`, data)


// ==========================================
// VEHICLE MANAGEMENT
// ==========================================

export const getParkingVehicles = () =>
    api.get('/parking-management/vehicles');


// ==========================================
// PARKING SESSION MANAGEMENT
// ==========================================

export const getParkingSessions = () =>
    api.get('/parking-management/sessions');


// ==========================================
// MANUAL PARKING SESSION CHECK-OUT
// ==========================================

export const manualCheckOut = (sessionId) =>
    api.post(
        `/parking-management/sessions/${sessionId}/manual-check-out`
    );


// ===============================
// PARKING RATES
// ===============================

// Get all parking rates
export const getParkingRates = () =>
  api.get('/parking-management/rates');

// Create a new parking rate
export const createParkingRate = (data) =>
  api.post('/parking-management/rates', data);

// Update an existing parking rate
export const updateParkingRate = (id, data) =>
  api.put(`/parking-management/rates/${id}`, data);

// Activate / Deactivate a parking rate
export const updateParkingRateStatus = (id, isActive) =>
  api.put(`/parking-management/rates/${id}/status`, isActive);


// Get all parking detection events
export const getParkingDetectionEvents = () =>
  api.get('/parking-management/detection-events');

// Get parking reports with optional date filters
export const getParkingReports = (params = {}) =>
  api.get('/parking-management/reports', { params });