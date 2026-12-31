
import { useEffect, useState } from 'react'
import {
  getMallFloors,
  getParkingFloors,
  createParkingFloor,
  updateParkingFloor,
  getParkingZones,
  createParkingZone,
  updateParkingZone
} from '../../services/parkingService'

import './FloorsZonesManagement.css'

function FloorsZonesManagement() {
  // Store mall floors and parking floors
  const [mallFloors, setMallFloors] = useState([])
  const [parkingFloors, setParkingFloors] = useState([])

  // Loading and error states
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Form visibility
  const [showForm, setShowForm] = useState(false)

  // Editing state
  const [editingId, setEditingId] = useState(null)

  // Store parking zones
const [parkingZones, setParkingZones] = useState([])

// Zone form visibility
const [showZoneForm, setShowZoneForm] = useState(false)

// Currently editing zone ID
const [editingZoneId, setEditingZoneId] = useState(null)

// Zone form data
const initialZoneForm = {
  name: '',
  parkingFloorId: ''
}

const [zoneFormData, setZoneFormData] = useState(initialZoneForm)

  // Form data
  const initialForm = {
    name: '',
    floorId: ''
  }

  const [formData, setFormData] = useState(initialForm)

  // Load mall floors and parking floors
  const fetchFloorData = async () => {
  try {
    setLoading(true)
    setError('')

    const [
      mallResponse,
      parkingResponse,
      zonesResponse
    ] = await Promise.all([
      getMallFloors(),
      getParkingFloors(),
      getParkingZones()
    ])

    setMallFloors(mallResponse.data)
    setParkingFloors(parkingResponse.data)
    setParkingZones(zonesResponse.data)

  } catch (err) {
    console.error('Floor and zone loading error:', err)

    setError(
      err.response?.data?.message ||
      'Unable to load floor and zone information.'
    )
  } finally {
    setLoading(false)
  }
}

  // Load data when component starts
  useEffect(() => {
    fetchFloorData()
  }, [])

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }))
  }

  // Open form for adding a new floor
  const handleAddFloor = () => {
    setEditingId(null)
    setFormData(initialForm)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Open form for editing an existing floor
  const handleEditFloor = (floor) => {
    setEditingId(floor.id)

    setFormData({
      name: floor.name,
      floorId: String(floor.floorId)
    })

    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Submit add or update request
  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const payload = {
        name: formData.name.trim(),
        floorId: Number(formData.floorId)
      }

      if (!payload.name || !payload.floorId) {
        setError('Please enter a floor name and select a mall floor.')
        return
      }

      if (editingId !== null) {
        await updateParkingFloor(editingId, payload)
        setSuccess('Parking floor updated successfully.')
      } else {
        await createParkingFloor(payload)
        setSuccess('Parking floor created successfully.')
      }

      setShowForm(false)
      setFormData(initialForm)
      setEditingId(null)

      await fetchFloorData()
    } catch (err) {
      console.error('Floor saving error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to save parking floor.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Cancel form
  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData(initialForm)
    setError('')
  }

  // Open form for adding a zone
const handleAddZone = () => {
  setEditingZoneId(null)
  setZoneFormData(initialZoneForm)
  setError('')
  setSuccess('')
  setShowZoneForm(true)
}

// Open form for editing a zone
const handleEditZone = (zone) => {
  setEditingZoneId(zone.id)

  setZoneFormData({
    name: zone.name,
    parkingFloorId: String(zone.parkingFloorId)
  })

  setError('')
  setSuccess('')
  setShowZoneForm(true)
}

// Handle zone input changes
const handleZoneInputChange = (e) => {
  const { name, value } = e.target

  setZoneFormData((prev) => ({
    ...prev,
    [name]: value
  }))
}

// Submit zone form
const handleZoneSubmit = async (e) => {
  e.preventDefault()

  try {
    setSaving(true)
    setError('')
    setSuccess('')

    const payload = {
      name: zoneFormData.name.trim(),
      parkingFloorId: Number(zoneFormData.parkingFloorId)
    }

    if (!payload.name || !payload.parkingFloorId) {
      setError('Please enter a zone name and select a parking floor.')
      return
    }

    if (editingZoneId !== null) {
      await updateParkingZone(editingZoneId, payload)
      setSuccess('Parking zone updated successfully.')
    } else {
      await createParkingZone(payload)
      setSuccess('Parking zone created successfully.')
    }

    setShowZoneForm(false)
    setEditingZoneId(null)
    setZoneFormData(initialZoneForm)

    await fetchFloorData()

  } catch (err) {
    console.error('Zone saving error:', err)

    setError(
      err.response?.data?.message ||
      'Unable to save parking zone.'
    )
  } finally {
    setSaving(false)
  }
}

// Cancel zone form
const handleZoneCancel = () => {
  setShowZoneForm(false)
  setEditingZoneId(null)
  setZoneFormData(initialZoneForm)
  setError('')
}

  return (
    <div className="parking-management-page">

      {/* Page heading */}
      <div className="dashboard-heading-row">
        <div>
          <span className="parking-eyebrow">
            PARKING MANAGEMENT
          </span>

          <h1 className="dashboard-title">
            Floors & Zones
          </h1>

          <p className="dashboard-subtitle">
            Manage parking floors and their associated zones.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={fetchFloorData}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Success message */}
      {success && (
        <div className="success-message">
          {success}
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* Parking floor form */}
      {showForm && (
        <section className="parking-section">
          <div className="parking-section-heading">
            <div>
              <h2>
                {editingId !== null
                  ? 'Edit Parking Floor'
                  : 'Add Parking Floor'}
              </h2>

              <p>
                Enter the parking floor information below.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="parking-floor-form">

            <div className="form-group">
              <label htmlFor="floorName">
                Parking Floor Name
              </label>

              <input
                id="floorName"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Example: Ground Floor Parking"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="mallFloor">
                Select Mall Floor
              </label>

              <select
                id="mallFloor"
                name="floorId"
                value={formData.floorId}
                onChange={handleInputChange}
                required
              >
                <option value="">
                  Select a mall floor
                </option>

                {mallFloors.map((floor) => (
                  <option
                    key={floor.id}
                    value={floor.id}
                  >
                    {floor.name} (Level {floor.level})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Update Floor'
                    : 'Save Floor'}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Parking floors table */}
      <section className="parking-section">

        <div className="parking-section-heading">
          <div>
            <h2>Parking Floors</h2>

            <p>
              View and manage registered parking floors.
            </p>
          </div>

          <button
            className="refresh-button"
            onClick={handleAddFloor}
          >
            + Add Parking Floor
          </button>
        </div>

        {loading ? (
          <p>Loading parking floors...</p>
        ) : parkingFloors.length === 0 ? (
          <p>No parking floors found.</p>
        ) : (
          <div className="parking-table-wrapper">
            <table className="parking-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Parking Floor</th>
                  <th>Mall Floor</th>
                  <th>Total Zones</th>
                  <th>Total Slots</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {parkingFloors.map((floor) => (
                  <tr key={floor.id}>
                    <td>{floor.id}</td>

                    <td>{floor.name}</td>

                    <td>{floor.mallFloorName}</td>

                    <td>{floor.totalZones}</td>

                    <td>{floor.totalSlots}</td>

                    <td>
                      <button
                        onClick={() => handleEditFloor(floor)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

            {/* ===================================
            PARKING ZONES MANAGEMENT
        =================================== */}

        <section className="parking-section">

        <div className="parking-section-heading">
            <div>
            <h2>Parking Zones</h2>
            <p>
                Manage zones within each parking floor.
            </p>
            </div>

            <button
            className="refresh-button"
            onClick={handleAddZone}
            >
            + Add Parking Zone
            </button>
        </div>

        {/* Add / Edit Zone Form */}
        {showZoneForm && (
            <div className="parking-zone-form-container">

            <h3>
                {editingZoneId !== null
                ? 'Edit Parking Zone'
                : 'Add Parking Zone'}
            </h3>

            <form
                className="parking-floor-form"
                onSubmit={handleZoneSubmit}
            >

                <div className="form-group">
                <label htmlFor="zoneName">
                    Zone Name
                </label>

                <input
                    id="zoneName"
                    type="text"
                    name="name"
                    value={zoneFormData.name}
                    onChange={handleZoneInputChange}
                    placeholder="Example: Ground Zone A"
                    required
                />
                </div>

                <div className="form-group">
                <label htmlFor="parkingFloorId">
                    Select Parking Floor
                </label>

                <select
                    id="parkingFloorId"
                    name="parkingFloorId"
                    value={zoneFormData.parkingFloorId}
                    onChange={handleZoneInputChange}
                    required
                >
                    <option value="">
                    Select a parking floor
                    </option>

                    {parkingFloors.map((floor) => (
                    <option
                        key={floor.id}
                        value={floor.id}
                    >
                        {floor.name}
                    </option>
                    ))}
                </select>
                </div>

                <div className="form-actions">

                <button type="submit" disabled={saving}>
                    {saving
                    ? 'Saving...'
                    : editingZoneId !== null
                        ? 'Update Zone'
                        : 'Save Zone'}
                </button>

                <button
                    type="button"
                    onClick={handleZoneCancel}
                    disabled={saving}
                >
                    Cancel
                </button>

                </div>

            </form>
            </div>
        )}

        {/* Zones Table */}
        {loading ? (
            <p>Loading parking zones...</p>
        ) : parkingZones.length === 0 ? (
            <p>No parking zones found.</p>
        ) : (

            <div className="parking-table-wrapper">

            <table className="parking-table">

                <thead>
                <tr>
                    <th>ID</th>
                    <th>Zone Name</th>
                    <th>Parking Floor</th>
                    <th>Total Slots</th>
                    <th>Total Cameras</th>
                    <th>Actions</th>
                </tr>
                </thead>

                <tbody>
                {parkingZones.map((zone) => (
                    <tr key={zone.id}>

                    <td>{zone.id}</td>

                    <td>{zone.name}</td>

                    <td>{zone.parkingFloorName}</td>

                    <td>{zone.totalSlots}</td>

                    <td>{zone.totalCameras}</td>

                    <td>
                        <button
                        onClick={() => handleEditZone(zone)}
                        >
                        Edit
                        </button>
                    </td>

                    </tr>
                ))}
                </tbody>

            </table>

            </div>
        )}

        </section>

      {/* Mall floors information */}
      <section className="parking-section">

        <div className="parking-section-heading">
          <div>
            <h2>Mall Floors</h2>

            <p>
              Available mall floors that can be assigned to parking.
            </p>
          </div>
        </div>

        <div className="dashboard-stats">
          {mallFloors.map((floor) => (
            <div
              className="stat-card parking-stat-card"
              key={floor.id}
            >
              <div className="parking-stat-header">
                <span className="parking-stat-icon">
                  🏢
                </span>

                <span className="parking-stat-label">
                  {floor.name}
                </span>
              </div>

              <h2>Level {floor.level}</h2>
            </div>
          ))}
        </div>
      </section>

    </div>
  )
}

export default FloorsZonesManagement
