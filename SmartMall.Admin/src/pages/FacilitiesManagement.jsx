



import { useEffect, useState } from 'react'
import api from '../services/api'
import '../styles/FacilitiesManagement.css'

const initialForm = {
  name: '',
  locationText: '',
  iconUrl: '',
  floorId: '',
  mapNodeId: ''
}

function FacilitiesManagement() {
  const [facilities, setFacilities] = useState([])
  const [floors, setFloors] = useState([])
  const [mapNodes, setMapNodes] = useState([])

  const [form, setForm] = useState(initialForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // ============================================
  // LOAD INITIAL DATA
  // ============================================

  useEffect(() => {
    loadInitialData()
  }, [])

  // ============================================
  // CLEAN UP IMAGE PREVIEW URL
  // ============================================

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview)
      }
    }
  }, [imagePreview])

  // ============================================
  // HANDLE API RESPONSE LISTS
  // ============================================

  const getList = (data, key) => {
    if (Array.isArray(data)) return data

    if (Array.isArray(data?.[key])) {
      return data[key]
    }

    if (Array.isArray(data?.data)) {
      return data.data
    }

    return []
  }

  // ============================================
  // LOAD FACILITIES, FLOORS AND MAP NODES
  // ============================================

  const loadInitialData = async () => {
    try {
      setLoading(true)
      setError('')

      const [
        facilityResponse,
        floorResponse,
        nodeResponse
      ] = await Promise.all([
        api.get('/facilities'),
        api.get('/facilities/floors'),
        api.get('/facilities/map-nodes')
      ])

      setFacilities(
        getList(facilityResponse.data, 'facilities')
      )

      setFloors(
        getList(floorResponse.data, 'floors')
      )

      setMapNodes(
        getList(nodeResponse.data, 'mapNodes')
      )

    } catch (err) {
      console.error('Facilities loading error:', err)

      setError(
        err.response?.data?.message ||
        'Failed to load facilities.'
      )

    } finally {
      setLoading(false)
    }
  }

  // ============================================
  // HANDLE FORM INPUT CHANGES
  // ============================================

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm(prev => ({
      ...prev,
      [name]: value,
      ...(name === 'floorId'
        ? { mapNodeId: '' }
        : {})
    }))
  }

  // ============================================
  // HANDLE IMAGE SELECTION
  // ============================================

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]

    if (!file) return

    setError('')

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ]

    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setError(
        'Only JPG, PNG and WEBP images are allowed.'
      )

      e.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(
        'Image size cannot exceed 5 MB.'
      )

      e.target.value = ''
      return
    }

    setImageFile(file)

    setImagePreview(
      URL.createObjectURL(file)
    )
  }

  // ============================================
  // REMOVE SELECTED OR EXISTING IMAGE
  // ============================================

  const handleRemoveImage = () => {
    setImageFile(null)
    setImagePreview('')

    setForm(prev => ({
      ...prev,
      iconUrl: ''
    }))

    const fileInput = document.getElementById(
      'facilityImage'
    )

    if (fileInput) {
      fileInput.value = ''
    }

    setError('')
  }

  // ============================================
  // UPLOAD IMAGE TO SUPABASE
  // ============================================

  const uploadFacilityImage = async () => {

    // No new image selected.
    // Keep existing image URL or empty URL.

    if (!imageFile) {
      return form.iconUrl
    }

    const formData = new FormData()

    formData.append('File', imageFile)

    const response = await api.post(
      '/facilities/upload-image',
      formData
    )

    // Backend returns imageUrl

    const uploadedImageUrl = response.data?.imageUrl

    if (!uploadedImageUrl) {
      throw new Error(
        'Image upload completed, but the image URL was not returned by the API.'
      )
    }

    return uploadedImageUrl
  }

  // ============================================
  // RESET FORM AND CLOSE POPUP
  // ============================================

  const resetForm = () => {
    setForm(initialForm)

    setEditingId(null)

    setImageFile(null)

    setImagePreview('')

    setError('')

    setShowForm(false)

    const fileInput = document.getElementById(
      'facilityImage'
    )

    if (fileInput) {
      fileInput.value = ''
    }
  }

  // ============================================
  // OPEN ADD FACILITY POPUP
  // ============================================

  const handleAdd = () => {
    setForm(initialForm)

    setEditingId(null)

    setImageFile(null)

    setImagePreview('')

    setError('')

    setSuccess('')

    setShowForm(true)
  }

  // ============================================
  // CREATE OR UPDATE FACILITY
  // ============================================

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.name.trim() || !form.locationText.trim()) {
      setError(
        'Please enter the facility name and location.'
      )

      return
    }

    if (!form.floorId || !form.mapNodeId) {
      setError(
        'Please select a floor and map node.'
      )

      return
    }

    try {
      setSaving(true)

      setError('')

      setSuccess('')

      // STEP 1: Upload new image if selected

      const uploadedIconUrl =
        await uploadFacilityImage()

      // STEP 2: Prepare facility payload

      const payload = {
        name: form.name.trim(),

        locationText: form.locationText.trim(),

        iconUrl: uploadedIconUrl || '',

        floorId: Number(form.floorId),

        mapNodeId: Number(form.mapNodeId)
      }

      // STEP 3: Create or Update

      if (editingId) {

        await api.put(
          `/facilities/${editingId}`,
          payload
        )

        setSuccess(
          'Facility updated successfully.'
        )

      } else {

        await api.post(
          '/facilities',
          payload
        )

        setSuccess(
          'Facility created successfully.'
        )
      }

      // STEP 4: Reset and reload

      resetForm()

      await loadInitialData()

    } catch (err) {
      console.error('Facility save error:', err)

      setError(
        err.response?.data?.message ||
        err.message ||
        'Failed to save facility.'
      )

    } finally {
      setSaving(false)
    }
  }

  // ============================================
  // OPEN EDIT FACILITY POPUP
  // ============================================

  const handleEdit = (facility) => {
    setEditingId(facility.id)

    setForm({
      name: facility.name || '',

      locationText: facility.locationText || '',

      iconUrl: facility.iconUrl || '',

      floorId: facility.floorId
        ? String(facility.floorId)
        : '',

      mapNodeId: facility.mapNodeId
        ? String(facility.mapNodeId)
        : ''
    })

    setImageFile(null)

    setImagePreview(
      facility.iconUrl || ''
    )

    setError('')

    setSuccess('')

    setShowForm(true)
  }

  // ============================================
  // DELETE FACILITY
  // ============================================

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this facility?'
    )

    if (!confirmed) return

    try {
      setError('')

      setSuccess('')

      await api.delete(
        `/facilities/${id}`
      )

      if (editingId === id) {
        resetForm()
      }

      setSuccess(
        'Facility deleted successfully.'
      )

      await loadInitialData()

    } catch (err) {
      console.error('Facility delete error:', err)

      setError(
        err.response?.data?.message ||
        'Failed to delete facility.'
      )
    }
  }

  // ============================================
  // GET FLOOR NAME
  // ============================================

  const getFloorName = (floorId) => {
    const floor = floors.find(
      item => item.id === floorId
    )

    return floor?.name || `Floor ${floorId || '-'}`
  }

  // ============================================
  // GET MAP NODE LABEL
  // ============================================

  const getNodeLabel = (nodeId) => {
    const node = mapNodes.find(
      item => item.id === nodeId
    )

    return node
      ? `Node ${node.id} (X: ${node.x}, Y: ${node.y})`
      : nodeId || '-'
  }

  // ============================================
  // FILTER MAP NODES BY SELECTED FLOOR
  // ============================================

  const filteredMapNodes = mapNodes.filter(
    node =>
      String(node.floorId) === String(form.floorId)
  )

  // ============================================
  // RENDER
  // ============================================

  return (
    <main className="dashboard-content facilities-page">

      {/* PAGE HEADER */}

      <div className="admin-page-header">

        <div>
          <h1 className="dashboard-title">
            Facilities Management
          </h1>

          <p className="dashboard-subtitle">
            Manage mall facilities and their indoor map locations.
          </p>
        </div>

        <div className="facility-header-actions">

          <span className="facility-count">
            {facilities.length} Facilities
          </span>

          <button
            type="button"
            className="facility-add-btn"
            onClick={handleAdd}
          >
            + Add Facility
          </button>

        </div>
      </div>

      {/* SUCCESS MESSAGE */}

      {success && (
        <div className="facility-alert facility-alert-success">
          {success}
        </div>
      )}

      {/* ERROR MESSAGE */}

      {error && !showForm && (
        <div className="facility-alert facility-alert-error">
          {error}
        </div>
      )}

      {/* ADD / EDIT POPUP MODAL */}

      {showForm && (

        <div
          className="facility-modal-overlay"
          onClick={(e) => {
            if (
              e.target === e.currentTarget &&
              !saving
            ) {
              resetForm()
            }
          }}
        >

          <div
            className="facility-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="facilityModalTitle"
          >

            {/* MODAL HEADER */}

            <div className="facility-modal-header">

              <div>
                <h2 id="facilityModalTitle">
                  {editingId
                    ? 'Edit Facility'
                    : 'Add New Facility'}
                </h2>

                <p>
                  Enter facility information and assign its map location.
                </p>
              </div>

              <button
                type="button"
                className="facility-modal-close"
                onClick={resetForm}
                disabled={saving}
                aria-label="Close"
              >
                ×
              </button>

            </div>

            {/* MODAL ERROR */}

            {error && (
              <div className="facility-alert facility-alert-error">
                {error}
              </div>
            )}

            {/* FACILITY FORM */}

            <form onSubmit={handleSubmit}>

              <div className="facility-form-grid">

                {/* FACILITY NAME */}

                <div className="facility-form-group">

                  <label htmlFor="facilityName">
                    Facility Name *
                  </label>

                  <input
                    id="facilityName"
                    type="text"
                    name="name"
                    placeholder="Enter facility name"
                    value={form.name}
                    onChange={handleChange}
                    disabled={saving}
                    required
                  />

                </div>

                {/* LOCATION */}

                <div className="facility-form-group">

                  <label htmlFor="facilityLocation">
                    Location Text *
                  </label>

                  <input
                    id="facilityLocation"
                    type="text"
                    name="locationText"
                    placeholder="Enter location"
                    value={form.locationText}
                    onChange={handleChange}
                    disabled={saving}
                    required
                  />

                </div>

                {/* IMAGE UPLOAD */}

                <div className="facility-form-group full-width">

                  <label htmlFor="facilityImage">
                    Facility Image
                  </label>

                  <input
                    id="facilityImage"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    disabled={saving}
                  />

                  <small>
                    Accepted formats: JPG, PNG and WEBP.
                    Maximum size: 5MB.
                  </small>

                  {/* IMAGE PREVIEW */}

                  {imagePreview && (

                    <div className="facility-image-preview-container">

                      <img
                        src={imagePreview}
                        alt="Facility preview"
                        className="facility-image-preview"
                      />

                      <button
                        type="button"
                        className="facility-remove-image-btn"
                        onClick={handleRemoveImage}
                        disabled={saving}
                      >
                        Remove Image
                      </button>

                    </div>
                  )}

                  {!imagePreview && (

                    <p className="facility-no-image-text">
                      No image selected.
                    </p>

                  )}

                </div>

                {/* FLOOR */}

                <div className="facility-form-group">

                  <label htmlFor="facilityFloor">
                    Floor *
                  </label>

                  <select
                    id="facilityFloor"
                    name="floorId"
                    value={form.floorId}
                    onChange={handleChange}
                    disabled={saving}
                    required
                  >

                    <option value="">
                      Select Floor
                    </option>

                    {floors.map(floor => (

                      <option
                        key={floor.id}
                        value={floor.id}
                      >
                        {floor.name}
                      </option>

                    ))}

                  </select>

                </div>

                {/* MAP NODE */}

                <div className="facility-form-group">

                  <label htmlFor="facilityMapNode">
                    Map Node *
                  </label>

                  <select
                    id="facilityMapNode"
                    name="mapNodeId"
                    value={form.mapNodeId}
                    onChange={handleChange}
                    disabled={!form.floorId || saving}
                    required
                  >

                    <option value="">
                      Select Map Node
                    </option>

                    {filteredMapNodes.map(node => (

                      <option
                        key={node.id}
                        value={node.id}
                      >
                        Node {node.id} - X: {node.x}, Y: {node.y}
                      </option>

                    ))}

                  </select>

                </div>

              </div>

              {/* FORM BUTTONS */}

              <div className="facility-form-actions">

                <button
                  type="button"
                  className="facility-reset-btn"
                  onClick={resetForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="facility-submit-btn"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Facility'
                      : 'Add Facility'}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      {/* FACILITIES TABLE */}

      <section className="facility-list-section">

        <div className="facility-section-header">

          <div>
            <h2>All Facilities</h2>

            <p>
              View and manage existing mall facilities.
            </p>
          </div>

        </div>

        {loading ? (

          <p className="dashboard-message">
            Loading facilities...
          </p>

        ) : facilities.length === 0 ? (

          <div className="facility-empty">

            <h3>No Facilities Found</h3>

            <p>
              Add a new facility using the Add Facility button.
            </p>

          </div>

        ) : (

          <div className="admin-table-container">

            <table className="admin-table facility-table">

              <thead>
                <tr>
                  <th>Icon</th>
                  <th>Facility Name</th>
                  <th>Location</th>
                  <th>Floor</th>
                  <th>Map Node</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {facilities.map(facility => (

                  <tr key={facility.id}>

                    {/* ICON */}

                    <td>

                      {facility.iconUrl ? (

                        <img
                          src={facility.iconUrl}
                          alt={facility.name}
                          className="facility-icon-preview"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />

                      ) : (

                        <span className="facility-no-icon">
                          —
                        </span>

                      )}

                    </td>

                    {/* FACILITY NAME */}

                    <td>
                      <strong>
                        {facility.name}
                      </strong>
                    </td>

                    {/* LOCATION */}

                    <td>
                      {facility.locationText || '-'}
                    </td>

                    {/* FLOOR */}

                    <td>
                      {getFloorName(facility.floorId)}
                    </td>

                    {/* MAP NODE */}

                    <td>
                      {getNodeLabel(facility.mapNodeId)}
                    </td>

                    {/* ACTIONS */}

                    <td>

                      <div className="facility-action-buttons">

                        <button
                          type="button"
                          className="facility-edit-btn"
                          onClick={() => handleEdit(facility)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="facility-delete-btn"
                          onClick={() => handleDelete(facility.id)}
                        >
                          Delete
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

    </main>
  )
}

export default FacilitiesManagement
