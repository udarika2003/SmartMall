


import { useEffect, useState } from 'react'
import api from '../services/api'
import '../styles/FoodDiningManagement.css'

const initialForm = {
  name: '',
  description: '',
  imageUrl: '',
  unitNumber: '',
  floorId: '',
  categoryId: '',
  mapNodeId: '',
  openTime: '',
  closeTime: '',
  hotline: ''
}

// Sri Lankan mobile and landline number validation
const hotlineRegex = /^(?:0[1-9]\d{8}|\+94[1-9]\d{8})$/

const getArray = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.$values)) return data.$values
  return []
}

// Convert different time formats into HH:mm.
// Supports: 10:00, 22:00, 10.00, 22.00,
// 10:00:00, 10.00 AM, 10:00 PM.
const normalizeTime = (value) => {
  if (value === null || value === undefined || value === '') {
    return ''
  }

  const time = String(value).trim().toUpperCase()

  // 24-hour format: 10:00, 22:00, 10.00, 22.00
  // Also supports seconds.
  const time24Match = time.match(
    /^(\d{1,2})[.:](\d{2})(?::\d{2})?$/
  )

  if (time24Match) {
    const hours = Number(time24Match[1])
    const minutes = Number(time24Match[2])

    if (hours > 23 || minutes > 59) {
      return ''
    }

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
  }

  // 12-hour format: 10.00 AM, 10:00 PM
  const time12Match = time.match(
    /^(\d{1,2})[.:](\d{2})\s*(AM|PM)$/
  )

  if (time12Match) {
    let hours = Number(time12Match[1])
    const minutes = Number(time12Match[2])
    const period = time12Match[3]

    if (hours < 1 || hours > 12 || minutes > 59) {
      return ''
    }

    if (period === 'AM' && hours === 12) {
      hours = 0
    }

    if (period === 'PM' && hours !== 12) {
      hours += 12
    }

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
  }

  return ''
}

// Display time in 12-hour format
const formatTime12Hour = (value) => {
  if (value === null || value === undefined || value === '') {
    return 'N/A'
  }

  const normalized = normalizeTime(value)

  if (!normalized) {
    return String(value)
  }

  const [hours, minutes] = normalized.split(':')
  const hour = Number(hours)

  const period = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12

  return `${String(displayHour).padStart(2, '0')}.${minutes} ${period}`
}

function EntertainmentManagement() {
  const [entertainment, setEntertainment] = useState([])
  const [categories, setCategories] = useState([])
  const [mapNodes, setMapNodes] = useState([])

  const [form, setForm] = useState(initialForm)
  const [showForm, setShowForm] = useState(false)
  const [selectedEntertainment, setSelectedEntertainment] = useState(null)

  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [hotlineError, setHotlineError] = useState('')

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Fetch Entertainment records
  const fetchEntertainment = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/entertainment')
      setEntertainment(getArray(response.data))
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Failed to load Entertainment. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Fetch Entertainment categories only
  const fetchEntertainmentCategories = async () => {
    try {
      const response = await api.get('/categories')
      const allCategories = getArray(response.data)

      const entertainmentCategories = allCategories.filter((category) => {
        const type = String(
          category.categoryType ??
          category.CategoryType ??
          ''
        ).trim().toLowerCase()

        return type === 'entertainment'
      })

      setCategories(entertainmentCategories)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Failed to load Entertainment categories.'
      )
    }
  }

  // Fetch shared Map Nodes
  const fetchMapNodes = async () => {
    try {
      const response = await api.get('/map-nodes')
      setMapNodes(getArray(response.data))
    } catch (err) {
      setMapNodes([])
      setError(
        err.response?.data?.message ||
        'Failed to load Map Nodes.'
      )
    }
  }

  useEffect(() => {
    fetchEntertainment()
    fetchEntertainmentCategories()
    fetchMapNodes()
  }, [])

  // Clean up temporary image preview URLs
  useEffect(() => {
    return () => {
      if (imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview)
      }
    }
  }, [imagePreview])

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'floorId' ? { mapNodeId: '' } : {})
    }))
  }

  // Handle Hotline changes
  const handleHotlineChange = (e) => {
    const value = e.target.value

    setForm((previous) => ({
      ...previous,
      hotline: value
    }))

    setHotlineError('')
  }

  // Validate Hotline
  const validateHotline = () => {
    const hotline = form.hotline.trim()

    // Hotline is optional
    if (!hotline) {
      setHotlineError('')
      return true
    }

    if (!hotlineRegex.test(hotline)) {
      setHotlineError(
        'Invalid hotline number. Use 0771234567, 0112345678 or +94771234567.'
      )
      return false
    }

    setHotlineError('')
    return true
  }

  // Handle image selection
  const handleImageChange = (e) => {
    const file = e.target.files?.[0]

    if (!file) return

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ]

    if (!allowedTypes.includes(file.type)) {
      setError('Please select a JPG, PNG or WEBP image.')
      e.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5 MB.')
      e.target.value = ''
      return
    }

    setError('')
    setSelectedImage(file)
    setImagePreview(URL.createObjectURL(file))
  }

  // Open Add Entertainment popup
  const handleAddEntertainment = () => {
    setSelectedEntertainment(null)
    setForm({ ...initialForm })
    setSelectedImage(null)
    setImagePreview('')
    setError('')
    setHotlineError('')
    setSuccess('')
    setShowForm(true)
  }

  // Open Edit Entertainment popup
  const handleEditEntertainment = (item) => {
    const existingImage = item.imageUrl ?? item.ImageUrl ?? ''

    setSelectedEntertainment(item)

    setForm({
      name: item.name ?? item.Name ?? '',
      description: item.description ?? item.Description ?? '',
      imageUrl: existingImage,
      unitNumber: item.unitNumber ?? item.UnitNumber ?? '',
      floorId: String(item.floorId ?? item.FloorId ?? ''),
      categoryId: String(item.categoryId ?? item.CategoryId ?? ''),
      mapNodeId: String(item.mapNodeId ?? item.MapNodeId ?? ''),
      openTime: normalizeTime(item.openTime ?? item.OpenTime),
      closeTime: normalizeTime(item.closeTime ?? item.CloseTime),
      hotline: item.hotline ?? item.Hotline ?? ''
    })

    setSelectedImage(null)
    setImagePreview(existingImage)
    setError('')
    setHotlineError('')
    setSuccess('')
    setShowForm(true)
  }

  // Close Add/Edit popup
  const handleCancel = () => {
    if (saving) return

    setShowForm(false)
    setSelectedEntertainment(null)
    setForm({ ...initialForm })
    setSelectedImage(null)
    setImagePreview('')
    setError('')
    setHotlineError('')
  }

  // Upload image through Admin API
  const uploadEntertainmentImage = async (file) => {
    const imageData = new FormData()
    imageData.append('File', file)

    const response = await api.post(
      '/entertainment/upload-image',
      imageData
    )

    const imageUrl =
      response.data.imageUrl ??
      response.data.ImageUrl

    if (!imageUrl) {
      throw new Error('Image uploaded but URL was not returned.')
    }

    return imageUrl
  }

  // Add or Update Entertainment
  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateHotline()) {
      return
    }

    // Normalize times into 24-hour HH:mm format
    const openTime = form.openTime
      ? normalizeTime(form.openTime)
      : null

    const closeTime = form.closeTime
      ? normalizeTime(form.closeTime)
      : null

    if (form.openTime && !openTime) {
      setError('Please enter a valid opening time.')
      return
    }

    if (form.closeTime && !closeTime) {
      setError('Please enter a valid closing time.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      let imageUrl = form.imageUrl

      if (selectedImage) {
        imageUrl = await uploadEntertainmentImage(selectedImage)
      }

      const entertainmentData = {
        name: form.name.trim(),
        description: form.description.trim(),
        imageUrl,
        unitNumber: form.unitNumber.trim(),
        floorId: Number(form.floorId),
        categoryId: Number(form.categoryId),

        mapNodeId: form.mapNodeId
          ? Number(form.mapNodeId)
          : null,

        // Send HH:mm format to API/database
        openTime,
        closeTime,

        hotline: form.hotline.trim()
      }

      if (selectedEntertainment) {
        const itemId =
          selectedEntertainment.id ?? selectedEntertainment.Id

        await api.put(
          `/entertainment/${itemId}`,
          entertainmentData
        )

        setSuccess('Entertainment updated successfully!')
      } else {
        await api.post('/entertainment', entertainmentData)
        setSuccess('Entertainment added successfully!')
      }

      await fetchEntertainment()

      setShowForm(false)
      setSelectedEntertainment(null)
      setForm({ ...initialForm })
      setSelectedImage(null)
      setImagePreview('')
      setHotlineError('')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.title ||
        err.message ||
        'Something went wrong. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Open Delete confirmation
  const handleDeleteEntertainment = (item) => {
    setSelectedEntertainment(item)
    setError('')
    setSuccess('')
    setShowDeleteModal(true)
  }

  // Cancel Delete
  const handleCancelDelete = () => {
    if (deleting) return

    setShowDeleteModal(false)
    setSelectedEntertainment(null)
    setError('')
  }

  // Confirm Delete
  const confirmDeleteEntertainment = async () => {
    if (!selectedEntertainment) return

    const itemId =
      selectedEntertainment.id ?? selectedEntertainment.Id

    try {
      setDeleting(true)
      setError('')
      setSuccess('')

      await api.delete(`/entertainment/${itemId}`)

      setShowDeleteModal(false)
      setSelectedEntertainment(null)
      setSuccess('Entertainment deleted successfully!')

      await fetchEntertainment()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.title ||
        'Failed to delete Entertainment. Please try again.'
      )
    } finally {
      setDeleting(false)
    }
  }

  // Filter Map Nodes by Floor ID
  const filteredMapNodes = mapNodes.filter((node) => {
    if (!form.floorId) return true

    const nodeFloorId = node.floorId ?? node.FloorId

    return Number(nodeFloorId) === Number(form.floorId)
  })

  // Get category name
  const getCategoryName = (categoryId) => {
    const category = categories.find(
      (item) => Number(item.id ?? item.Id) === Number(categoryId)
    )

    return category
      ? category.name ?? category.Name
      : `Category ID: ${categoryId ?? 'N/A'}`
  }

  // Get Map Node name
  const getMapNodeName = (mapNodeId) => {
    if (!mapNodeId) return 'Not assigned'

    const node = mapNodes.find(
      (item) => Number(item.id ?? item.Id) === Number(mapNodeId)
    )

    return node
      ? `${node.name ?? node.Name} (ID: ${node.id ?? node.Id})`
      : `Map Node ID: ${mapNodeId}`
  }

  return (
    <div className="dashboard-content">

      {/* PAGE HEADER */}
      <div className="admin-page-header">
        <div>
          <h1 className="dashboard-title">
            Entertainment Management
          </h1>

          <p className="dashboard-subtitle">
            View, add and manage entertainment facilities in the shopping mall.
          </p>
        </div>

        <div className="food-dining-header-actions">
          <button
            type="button"
            className="create-admin-button"
            onClick={handleAddEntertainment}
          >
            + Add New Entertainment
          </button>
        </div>
      </div>

      {success && (
        <p className="admin-success">
          {success}
        </p>
      )}

      {error && !showForm && !showDeleteModal && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {/* ADD / EDIT MODAL */}
      {showForm && (
        <div
          className="food-dining-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) {
              handleCancel()
            }
          }}
        >
          <section
            className="food-dining-form-section"
            role="dialog"
            aria-modal="true"
            aria-labelledby="entertainment-modal-title"
          >
            <div className="food-dining-modal-header">
              <h2 id="entertainment-modal-title">
                {selectedEntertainment
                  ? 'Edit Entertainment'
                  : 'Add New Entertainment'}
              </h2>

              <button
                type="button"
                className="food-dining-modal-close"
                onClick={handleCancel}
                disabled={saving}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {error && (
                <div
                  className="admin-error food-dining-form-error"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <div className="food-dining-form-grid">

                {/* NAME */}
                <div className="food-dining-form-group">
                  <label htmlFor="entertainment-name">
                    Entertainment Name *
                  </label>

                  <input
                    id="entertainment-name"
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter entertainment name"
                    maxLength={150}
                    required
                  />
                </div>

                {/* UNIT NUMBER */}
                <div className="food-dining-form-group">
                  <label htmlFor="entertainment-unit">
                    Unit Number *
                  </label>

                  <input
                    id="entertainment-unit"
                    type="text"
                    name="unitNumber"
                    value={form.unitNumber}
                    onChange={handleChange}
                    placeholder="Example: E-12"
                    required
                  />
                </div>

                {/* DESCRIPTION */}
                <div className="food-dining-form-group food-dining-description-group">
                  <label htmlFor="entertainment-description">
                    Description
                  </label>

                  <textarea
                    id="entertainment-description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Enter entertainment description"
                    rows={3}
                    maxLength={1000}
                  />
                </div>

                {/* IMAGE */}
                <div className="food-dining-form-group">
                  <label htmlFor="entertainment-image">
                    Entertainment Image
                  </label>

                  <input
                    id="entertainment-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                  />

                  <small>
                    JPG, PNG or WEBP. Maximum 5 MB.
                  </small>

                  {imagePreview && (
                    <div className="food-dining-image-preview">
                      <img
                        src={imagePreview}
                        alt="Entertainment preview"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />

                      <button
                        type="button"
                        className="admin-secondary-button"
                        onClick={() => {
                          setSelectedImage(null)
                          setImagePreview('')
                          setForm((previous) => ({
                            ...previous,
                            imageUrl: ''
                          }))
                        }}
                      >
                        Remove Image
                      </button>
                    </div>
                  )}
                </div>

                {/* FLOOR ID */}
                <div className="food-dining-form-group">
                  <label htmlFor="entertainment-floor">
                    Floor ID *
                  </label>

                  <input
                    id="entertainment-floor"
                    type="number"
                    name="floorId"
                    value={form.floorId}
                    onChange={handleChange}
                    min="1"
                    required
                  />

                  <small>
                    Enter the Floor ID to filter its Map Nodes.
                  </small>
                </div>

                {/* CATEGORY */}
                <div className="food-dining-form-group">
                  <label htmlFor="entertainment-category">
                    Entertainment Category *
                  </label>

                  <select
                    id="entertainment-category"
                    name="categoryId"
                    value={form.categoryId}
                    onChange={handleChange}
                    required
                  >
                    <option value="">
                      Select Entertainment Category
                    </option>

                    {categories.map((category) => {
                      const categoryId = category.id ?? category.Id
                      const categoryName = category.name ?? category.Name

                      return (
                        <option key={categoryId} value={categoryId}>
                          {categoryName}
                        </option>
                      )
                    })}
                  </select>

                  {categories.length === 0 && (
                    <small>
                      No Entertainment categories available. Check Category Type = entertainment.
                    </small>
                  )}
                </div>

                {/* MAP NODE */}
                <div className="food-dining-form-group">
                  <label htmlFor="entertainment-map-node">
                    Map Node
                  </label>

                  <select
                    id="entertainment-map-node"
                    name="mapNodeId"
                    value={form.mapNodeId}
                    onChange={handleChange}
                  >
                    <option value="">
                      No Map Node
                    </option>

                    {filteredMapNodes.map((node) => {
                      const nodeId = node.id ?? node.Id
                      const nodeName = node.name ?? node.Name

                      return (
                        <option key={nodeId} value={nodeId}>
                          {`ID ${nodeId} - ${nodeName}`}
                        </option>
                      )
                    })}
                  </select>

                  {!form.floorId && (
                    <small>
                      Enter a Floor ID to filter Map Nodes by floor.
                    </small>
                  )}

                  {form.floorId && filteredMapNodes.length === 0 && (
                    <small>
                      No Map Nodes found for this Floor ID.
                    </small>
                  )}
                </div>

                {/* OPENING TIME */}
                <div className="food-dining-form-group">
                  <label htmlFor="entertainment-open-time">
                    Opening Time
                  </label>

                  <input
                    id="entertainment-open-time"
                    type="time"
                    name="openTime"
                    value={form.openTime}
                    onChange={handleChange}
                  />
                </div>

                {/* CLOSING TIME */}
                <div className="food-dining-form-group">
                  <label htmlFor="entertainment-close-time">
                    Closing Time
                  </label>

                  <input
                    id="entertainment-close-time"
                    type="time"
                    name="closeTime"
                    value={form.closeTime}
                    onChange={handleChange}
                  />
                </div>

                {/* HOTLINE */}
                <div className="food-dining-form-group">
                  <label htmlFor="entertainment-hotline">
                    Hotline Number
                  </label>

                  <input
                    id="entertainment-hotline"
                    type="tel"
                    name="hotline"
                    value={form.hotline}
                    onChange={handleHotlineChange}
                    placeholder="0771234567 or +94771234567"
                    maxLength={12}
                    aria-invalid={Boolean(hotlineError)}
                    aria-describedby="entertainment-hotline-error"
                  />

                  {hotlineError && (
                    <p
                      id="entertainment-hotline-error"
                      className="admin-error"
                      role="alert"
                    >
                      {hotlineError}
                    </p>
                  )}
                </div>

              </div>

              {/* FORM BUTTONS */}
              <div className="food-dining-form-actions">
                <button
                  type="button"
                  className="admin-secondary-button"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-primary-button"
                  disabled={saving || categories.length === 0}
                >
                  {saving
                    ? 'Saving...'
                    : selectedEntertainment
                      ? 'Update Entertainment'
                      : 'Add Entertainment'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && selectedEntertainment && (
        <div
          className="food-dining-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              handleCancelDelete()
            }
          }}
        >
          <section
            className="food-dining-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-entertainment-title"
          >
            <div className="food-dining-modal-header">
              <h2 id="delete-entertainment-title">
                Delete Entertainment?
              </h2>

              <button
                type="button"
                className="food-dining-modal-close"
                onClick={handleCancelDelete}
                disabled={deleting}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <p>
              Are you sure you want to delete
              <strong>
                {' '}{selectedEntertainment.name ?? selectedEntertainment.Name}
              </strong>?
            </p>

            <p>
              This action cannot be undone.
            </p>

            {error && (
              <div className="admin-error" role="alert">
                {error}
              </div>
            )}

            <div className="food-dining-form-actions">
              <button
                type="button"
                className="admin-secondary-button"
                onClick={handleCancelDelete}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                type="button"
                className="admin-delete-button"
                onClick={confirmDeleteEntertainment}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Entertainment'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ENTERTAINMENT LIST */}
      <div className="food-dining-list-heading">
        <h2>All Entertainment</h2>
        <span>{entertainment.length} entertainment facilities</span>
      </div>

      {loading ? (
        <p className="dashboard-message">
          Loading Entertainment...
        </p>
      ) : entertainment.length === 0 ? (
        <p className="dashboard-message">
          No Entertainment records found.
        </p>
      ) : (
        <div className="food-dining-grid">
          {entertainment.map((item) => {
            const itemId = item.id ?? item.Id
            const itemName = item.name ?? item.Name
            const imageUrl = item.imageUrl ?? item.ImageUrl

            return (
              <div className="food-dining-card" key={itemId}>
                {imageUrl && (
                  <img
                    className="food-dining-image"
                    src={imageUrl}
                    alt={itemName}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                )}

                <div className="food-dining-card-content">
                  <h2>{itemName}</h2>

                  <p>
                    {(item.description ?? item.Description) ||
                      'No description available.'}
                  </p>

                  <div className="food-dining-details">
                    <span>
                      <strong>Unit:</strong>{' '}
                      {item.unitNumber ?? item.UnitNumber ?? 'N/A'}
                    </span>

                    <span>
                      <strong>Floor ID:</strong>{' '}
                      {item.floorId ?? item.FloorId ?? 'N/A'}
                    </span>

                    <span>
                      <strong>Category:</strong>{' '}
                      {getCategoryName(item.categoryId ?? item.CategoryId)}
                    </span>

                    <span>
                      <strong>Map Node:</strong>{' '}
                      {getMapNodeName(item.mapNodeId ?? item.MapNodeId)}
                    </span>

                    <span>
                      <strong>Opening:</strong>{' '}
                      {formatTime12Hour(item.openTime ?? item.OpenTime)}
                    </span>

                    <span>
                      <strong>Closing:</strong>{' '}
                      {formatTime12Hour(item.closeTime ?? item.CloseTime)}
                    </span>

                    <span>
                      <strong>Hotline:</strong>{' '}
                      {item.hotline ?? item.Hotline ?? 'N/A'}
                    </span>
                  </div>

                  <div className="food-dining-card-actions">
                    <button
                      type="button"
                      className="admin-primary-button"
                      onClick={() => handleEditEntertainment(item)}
                    >
                      Edit Entertainment
                    </button>

                    <button
                      type="button"
                      className="admin-delete-button"
                      onClick={() => handleDeleteEntertainment(item)}
                    >
                      Delete Entertainment
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

    </div>
  )
}

export default EntertainmentManagement