
import { useEffect, useState } from 'react'
import {
  getParkingCameras,
  getParkingZones,
  createParkingCamera,
  updateParkingCamera,
  updateParkingCameraStatus
} from '../../services/parkingService'

import './ParkingCamerasManagement.css'

const initialFormData = {
  cameraCode: '',
  cameraName: '',
  parkingZoneId: '',
  cameraRole: '1',
  sourceType: 'IP',
  sourceReference: ''
}

const roleNames = {
  1: 'Entry',
  2: 'Exit',
  3: 'Tracking'
}

function ParkingCamerasManagement() {
  const [cameras, setCameras] = useState([])
  const [zones, setZones] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [formData, setFormData] = useState(initialFormData)

  // Load cameras and zones from the backend.
  const fetchCameraData = async () => {
    try {
      setLoading(true)
      setError('')

      const [cameraResponse, zoneResponse] = await Promise.all([
        getParkingCameras(),
        getParkingZones()
      ])

      setCameras(cameraResponse.data)
      setZones(zoneResponse.data)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load parking camera information.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCameraData()
  }, [])

  // Update form fields.
  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  // Open the form for adding a camera.
  const handleAdd = () => {
    setEditingId(null)
    setFormData(initialFormData)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Open the form with existing camera details.
  const handleEdit = (camera) => {
    setEditingId(camera.id)

    setFormData({
      cameraCode: camera.cameraCode,
      cameraName: camera.cameraName,
      parkingZoneId: String(camera.parkingZoneId),
      cameraRole: String(camera.cameraRole),
      sourceType: camera.sourceType,
      sourceReference: camera.sourceReference || ''
    })

    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Create or update a camera.
  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const payload = {
        cameraCode: formData.cameraCode.trim(),
        cameraName: formData.cameraName.trim(),
        parkingZoneId: Number(formData.parkingZoneId),
        cameraRole: Number(formData.cameraRole),
        sourceType: formData.sourceType,
        sourceReference: formData.sourceReference.trim() || null
      }

      if (editingId) {
        await updateParkingCamera(editingId, payload)
        setSuccess('Camera updated successfully.')
      } else {
        await createParkingCamera(payload)
        setSuccess('Camera added successfully.')
      }

      setShowForm(false)
      setEditingId(null)
      setFormData(initialFormData)

      await fetchCameraData()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to save camera details.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Activate or deactivate a camera.
  const handleStatusChange = async (camera) => {
    const action = camera.isActive ? 'deactivate' : 'activate'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${camera.cameraName}?`
    )

    if (!confirmed) return

    try {
      setError('')
      setSuccess('')

      await updateParkingCameraStatus(camera.id, {
        isActive: !camera.isActive
      })

      setSuccess(
        camera.isActive
          ? 'Camera deactivated successfully.'
          : 'Camera activated successfully.'
      )

      await fetchCameraData()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update camera status.'
      )
    }
  }

  const totalCameras = cameras.length
  const activeCameras = cameras.filter(camera => camera.isActive).length
  const inactiveCameras = totalCameras - activeCameras

  return (
    <div className="parking-management-page camera-management-page">

      {/* Page heading */}
      <div className="dashboard-heading-row">
        <div>
          <span className="parking-eyebrow">PARKING MANAGEMENT</span>
          <h1 className="dashboard-title">ANPR Camera Management</h1>
          <p className="dashboard-subtitle">
            Manage parking cameras and their assigned zones.
          </p>
        </div>

        <div className="camera-header-actions">
          <button
            type="button"
            className="refresh-button"
            onClick={fetchCameraData}
            disabled={loading}
          >
            Refresh
          </button>

          <button
            type="button"
            className="camera-add-button"
            onClick={handleAdd}
          >
            + Add Camera
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="camera-error-message">
          {error}
        </div>
      )}

      {success && (
        <div className="success-message">
          {success}
        </div>
      )}

      {/* Summary cards */}
      <div className="camera-summary-grid">
        <div className="camera-summary-card">
          <span>Total Cameras</span>
          <h2>{totalCameras}</h2>
        </div>

        <div className="camera-summary-card active">
          <span>Active Cameras</span>
          <h2>{activeCameras}</h2>
        </div>

        <div className="camera-summary-card inactive">
          <span>Inactive Cameras</span>
          <h2>{inactiveCameras}</h2>
        </div>
      </div>

      {/* Add / Edit form */}
      {showForm && (
        <section className="parking-section camera-form-section">
          <div className="parking-section-heading">
            <div>
              <h2>
                {editingId ? 'Edit Camera' : 'Add New Camera'}
              </h2>
              <p>
                Enter the camera information below.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="camera-form-grid">

              <div className="form-group">
                <label>Camera Code *</label>
                <input
                  type="text"
                  name="cameraCode"
                  value={formData.cameraCode}
                  onChange={handleChange}
                  placeholder="e.g. CAM-ENTRY-A"
                  required
                />
              </div>

              <div className="form-group">
                <label>Camera Name *</label>
                <input
                  type="text"
                  name="cameraName"
                  value={formData.cameraName}
                  onChange={handleChange}
                  placeholder="e.g. Ground Entry Camera"
                  required
                />
              </div>

              <div className="form-group">
                <label>Parking Zone *</label>
                <select
                  name="parkingZoneId"
                  value={formData.parkingZoneId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Parking Zone</option>

                  {zones.map(zone => (
                    <option key={zone.id} value={zone.id}>
                      {zone.parkingFloorName
                        ? `${zone.parkingFloorName} - `
                        : ''}
                      {zone.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Camera Role *</label>
                <select
                  name="cameraRole"
                  value={formData.cameraRole}
                  onChange={handleChange}
                  required
                >
                  <option value="1">Entry</option>
                  <option value="2">Exit</option>
                  <option value="3">Tracking</option>
                </select>
              </div>

              <div className="form-group">
                <label>Source Type *</label>
                <select
                  name="sourceType"
                  value={formData.sourceType}
                  onChange={handleChange}
                  required
                >
                  <option value="IP">IP Camera</option>
                  <option value="USB">USB Camera</option>
                  <option value="RTSP">RTSP Stream</option>
                </select>
              </div>

              <div className="form-group">
                <label>Source Reference</label>
                <input
                  type="text"
                  name="sourceReference"
                  value={formData.sourceReference}
                  onChange={handleChange}
                  placeholder="Optional device reference"
                />
              </div>

            </div>

            <div className="camera-form-actions">
              <button
                type="button"
                className="camera-cancel-button"
                onClick={() => {
                  setShowForm(false)
                  setEditingId(null)
                  setFormData(initialFormData)
                }}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="camera-save-button"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Camera'
                    : 'Save Camera'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Camera table */}
      <section className="parking-section">
        <div className="parking-section-heading">
          <div>
            <h2>Registered Cameras</h2>
            <p>View and manage all registered parking cameras.</p>
          </div>
        </div>

        {loading ? (
          <p className="camera-loading">Loading cameras...</p>
        ) : cameras.length === 0 ? (
          <div className="camera-empty-state">
            <h3>No cameras found</h3>
            <p>Add a parking camera to get started.</p>
          </div>
        ) : (
          <div className="parking-table-wrapper">
            <table className="parking-table camera-table">
              <thead>
                <tr>
                  <th>Camera</th>
                  <th>Role</th>
                  <th>Floor / Zone</th>
                  <th>Source</th>
                  <th>Last Seen</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {cameras.map(camera => (
                  <tr key={camera.id}>
                    <td>
                      <div className="camera-name-cell">
                        <strong>{camera.cameraName}</strong>
                        <span>{camera.cameraCode}</span>
                      </div>
                    </td>

                    <td>
                      <span className={`camera-role-badge role-${camera.cameraRole}`}>
                        {roleNames[camera.cameraRole] || camera.cameraRoleName}
                      </span>
                    </td>

                    <td>
                      <div className="camera-zone-cell">
                        <strong>{camera.parkingFloorName || '—'}</strong>
                        <span>{camera.zoneName || '—'}</span>
                      </div>
                    </td>

                    <td>{camera.sourceType}</td>

                    <td>
                      {camera.lastSeenAt
                        ? new Date(camera.lastSeenAt).toLocaleString()
                        : 'Not available'}
                    </td>

                    <td>
                      <span className={`camera-status-badge ${camera.isActive ? 'active' : 'inactive'}`}>
                        {camera.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td>
                      <div className="camera-action-buttons">
                        <button
                          type="button"
                          className="camera-edit-button"
                          onClick={() => handleEdit(camera)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className={camera.isActive
                            ? 'camera-deactivate-button'
                            : 'camera-activate-button'}
                          onClick={() => handleStatusChange(camera)}
                        >
                          {camera.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </div>
  )
}

export default ParkingCamerasManagement
