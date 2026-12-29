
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
  hotlineNumber: ''
}

// Sri Lankan hotline validation (optional field)
const hotlineRegex = /^(?:0[1-9]\d{8}|\+94[1-9]\d{8})$/

const validateHotline = (hotline) => {
  const value = String(hotline ?? '').trim()

  if (!value) return ''

  if (!hotlineRegex.test(value)) {
    return 'Invalid hotline number. Use 0771234567, 0112345678 or +94771234567.'
  }

  return ''
}

const getArray = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.$values)) return data.$values
  return []
}

// Convert API time into 24-hour HH:mm format for input type="time"
const normalizeTime = (value) => {
  if (!value) return ''

  const time = String(value).trim().toUpperCase()

  // Already in 24-hour format: 09:30 or 09:30:00
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(time)) {
    const [hours, minutes] = time.split(':')
    const hourNumber = Number(hours)
    const minuteNumber = Number(minutes)

    if (hourNumber > 23 || minuteNumber > 59) return ''

    return `${hours.padStart(2, '0')}:${minutes}`
  }

  // Convert AM/PM format into 24-hour format
  const match = time.match(/^(\d{1,2})[.:](\d{2})\s*(AM|PM)$/)

  if (match) {
    let hours = Number(match[1])
    const minutes = match[2]
    const period = match[3]

    if (hours < 1 || hours > 12 || Number(minutes) > 59) {
      return ''
    }

    if (period === 'AM' && hours === 12) {
      hours = 0
    }

    if (period === 'PM' && hours !== 12) {
      hours += 12
    }

    return `${String(hours).padStart(2, '0')}:${minutes}`
  }

  return ''
}

// Convert time into 12-hour AM/PM format for card display
const formatTime12Hour = (value) => {
  if (!value) return 'N/A'

  const normalized = normalizeTime(value)

  if (!normalized) return value

  const [hours, minutes] = normalized.split(':')
  const hour = Number(hours)

  const period = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12

  return `${String(displayHour).padStart(2, '0')}:${minutes} ${period}`
}

function FoodDiningManagement() {
  const [foodDining, setFoodDining] = useState([])
  const [categories, setCategories] = useState([])
  const [mapNodes, setMapNodes] = useState([])

  const [form, setForm] = useState(initialForm)
  const [showForm, setShowForm] = useState(false)
  const [selectedFoodDining, setSelectedFoodDining] = useState(null)

  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [hotlineError, setHotlineError] = useState('')

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Fetch all Food Dining records
  const fetchFoodDining = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/food-dining')
      setFoodDining(getArray(response.data))
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Failed to load Food Dining. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Fetch Food categories only
  const fetchFoodCategories = async () => {
    try {
      const response = await api.get('/categories')
      const allCategories = getArray(response.data)

      const foodCategories = allCategories.filter((category) => {
        const type = String(
          category.categoryType ?? category.CategoryType ?? ''
        ).trim().toLowerCase()

        return type === 'food'
      })

      setCategories(foodCategories)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Failed to load Food Dining categories.'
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
    fetchFoodDining()
    fetchFoodCategories()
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

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'floorId' ? { mapNodeId: '' } : {})
    }))

    if (name === 'hotlineNumber') {
      setHotlineError('')
    }
  }

  // Handle image selection
  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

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

  // Open Add Food Dining popup
  const handleAddFoodDining = () => {
    setSelectedFoodDining(null)
    setForm({ ...initialForm })
    setSelectedImage(null)
    setImagePreview('')
    setError('')
    setSuccess('')
    setHotlineError('')
    setShowForm(true)
  }

  // Open Edit Food Dining popup
  const handleEditFoodDining = (item) => {
    const existingImage = item.imageUrl ?? item.ImageUrl ?? ''

    setSelectedFoodDining(item)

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
      hotlineNumber: item.hotlineNumber ?? item.HotlineNumber ?? ''
    })

    setSelectedImage(null)
    setImagePreview(existingImage)
    setError('')
    setSuccess('')
    setHotlineError('')
    setShowForm(true)
  }

  // Close Add/Edit popup
  const handleCancel = () => {
    if (saving) return

    setShowForm(false)
    setSelectedFoodDining(null)
    setForm({ ...initialForm })
    setSelectedImage(null)
    setImagePreview('')
    setError('')
    setHotlineError('')
  }

  // Upload image to Supabase through Admin API
  const uploadFoodDiningImage = async (file) => {
    const imageData = new FormData()
    imageData.append('File', file)

    const response = await api.post(
      '/food-dining/upload-image',
      imageData
    )

    const imageUrl =
      response.data.imageUrl ?? response.data.ImageUrl

    if (!imageUrl) {
      throw new Error('Image uploaded but URL was not returned.')
    }

    return imageUrl
  }

  // Add or Update Food Dining
  const handleSubmit = async (e) => {
    e.preventDefault()

    const hotlineValidationError = validateHotline(form.hotlineNumber)

    if (hotlineValidationError) {
      setHotlineError(hotlineValidationError)
      return
    }

    setHotlineError('')
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      let imageUrl = form.imageUrl

      if (selectedImage) {
        imageUrl = await uploadFoodDiningImage(selectedImage)
      }

      const foodDiningData = {
        name: form.name.trim(),
        description: form.description.trim(),
        imageUrl,
        unitNumber: form.unitNumber.trim(),
        floorId: Number(form.floorId),
        categoryId: Number(form.categoryId),
        mapNodeId: form.mapNodeId ? Number(form.mapNodeId) : null,
        openTime: form.openTime,
        closeTime: form.closeTime,
        hotlineNumber: form.hotlineNumber.trim()
      }

      if (selectedFoodDining) {
        const itemId =
          selectedFoodDining.id ?? selectedFoodDining.Id

        await api.put(`/food-dining/${itemId}`, foodDiningData)
        setSuccess('Food Dining updated successfully!')
      } else {
        await api.post('/food-dining', foodDiningData)
        setSuccess('Food Dining added successfully!')
      }

      await fetchFoodDining()

      setShowForm(false)
      setSelectedFoodDining(null)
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

  // Open Delete confirmation modal
  const handleDeleteFoodDining = (item) => {
    setSelectedFoodDining(item)
    setError('')
    setSuccess('')
    setShowDeleteModal(true)
  }

  // Cancel Delete
  const handleCancelDelete = () => {
    if (deleting) return

    setShowDeleteModal(false)
    setSelectedFoodDining(null)
    setError('')
  }

  // Confirm Delete Food Dining
  const confirmDeleteFoodDining = async () => {
    if (!selectedFoodDining) return

    const itemId =
      selectedFoodDining.id ?? selectedFoodDining.Id

    try {
      setDeleting(true)
      setError('')
      setSuccess('')

      await api.delete(`/food-dining/${itemId}`)

      setShowDeleteModal(false)
      setSelectedFoodDining(null)
      setSuccess('Food Dining deleted successfully!')

      await fetchFoodDining()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.title ||
        'Failed to delete Food Dining. Please try again.'
      )
    } finally {
      setDeleting(false)
    }
  }

  // Filter Map Nodes according to entered Floor ID
  const filteredMapNodes = mapNodes.filter((node) => {
    if (!form.floorId) return true

    const nodeFloorId = node.floorId ?? node.FloorId
    return Number(nodeFloorId) === Number(form.floorId)
  })

  // Get Food category name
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
            Food and Dining Management
          </h1>

          <p className="dashboard-subtitle">
            View, add and manage food outlets in the shopping mall.
          </p>
        </div>

        <div className="food-dining-header-actions">
          <button
            type="button"
            className="create-admin-button"
            onClick={handleAddFoodDining}
          >
            + Add New Food Dining
          </button>
        </div>
      </div>

      {success && (
        <p className="admin-success">{success}</p>
      )}

      {error && !showForm && !showDeleteModal && (
        <p className="admin-error" role="alert">{error}</p>
      )}

      {/* ADD / EDIT FOOD DINING MODAL */}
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
            aria-labelledby="food-dining-modal-title"
          >
            <div className="food-dining-modal-header">
              <h2 id="food-dining-modal-title">
                {selectedFoodDining
                  ? 'Edit Food Dining'
                  : 'Add New Food Dining'}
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
                {/* FOOD DINING NAME */}
                <div className="food-dining-form-group">
                  <label htmlFor="food-dining-name">
                    Food Dining Name *
                  </label>

                  <input
                    id="food-dining-name"
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter food dining name"
                    maxLength={150}
                    required
                  />
                </div>

                {/* UNIT NUMBER */}
                <div className="food-dining-form-group">
                  <label htmlFor="food-dining-unit">
                    Unit Number *
                  </label>

                  <input
                    id="food-dining-unit"
                    type="text"
                    name="unitNumber"
                    value={form.unitNumber}
                    onChange={handleChange}
                    placeholder="Example: F-12"
                    required
                  />
                </div>

                {/* DESCRIPTION */}
                <div className="food-dining-form-group food-dining-description-group">
                  <label htmlFor="food-dining-description">
                    Description
                  </label>

                  <textarea
                    id="food-dining-description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Enter food dining description"
                    rows={3}
                    maxLength={1000}
                  />
                </div>

                {/* IMAGE */}
                <div className="food-dining-form-group">
                  <label htmlFor="food-dining-image">
                    Food Dining Image
                  </label>

                  <input
                    id="food-dining-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                  />

                  <small>JPG, PNG or WEBP. Maximum 5 MB.</small>

                  {imagePreview && (
                    <div className="food-dining-image-preview">
                      <img
                        src={imagePreview}
                        alt="Food Dining preview"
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
                  <label htmlFor="food-dining-floor">
                    Floor ID *
                  </label>

                  <input
                    id="food-dining-floor"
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

                {/* FOOD CATEGORY */}
                <div className="food-dining-form-group">
                  <label htmlFor="food-dining-category">
                    Food Dining Category *
                  </label>

                  <select
                    id="food-dining-category"
                    name="categoryId"
                    value={form.categoryId}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Food Dining Category</option>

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
                      No Food categories available. Check Category Type = food.
                    </small>
                  )}
                </div>

                {/* MAP NODE */}
                <div className="food-dining-form-group">
                  <label htmlFor="food-dining-map-node">
                    Map Node
                  </label>

                  <select
                    id="food-dining-map-node"
                    name="mapNodeId"
                    value={form.mapNodeId}
                    onChange={handleChange}
                  >
                    <option value="">No Map Node</option>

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
                  <label htmlFor="food-dining-open-time">
                    Opening Time
                  </label>

                  <input
                    id="food-dining-open-time"
                    type="time"
                    name="openTime"
                    value={form.openTime}
                    onChange={handleChange}
                  />
                </div>

                {/* CLOSING TIME */}
                <div className="food-dining-form-group">
                  <label htmlFor="food-dining-close-time">
                    Closing Time
                  </label>

                  <input
                    id="food-dining-close-time"
                    type="time"
                    name="closeTime"
                    value={form.closeTime}
                    onChange={handleChange}
                  />
                </div>

                {/* HOTLINE - OPTIONAL */}
                <div className="food-dining-form-group">
                  <label htmlFor="food-dining-hotline">
                    Hotline Number
                  </label>

                  <input
                    id="food-dining-hotline"
                    type="tel"
                    name="hotlineNumber"
                    value={form.hotlineNumber}
                    onChange={handleChange}
                    placeholder="0771234567 or +94771234567"
                    maxLength={12}
                    aria-invalid={Boolean(hotlineError)}
                    aria-describedby={
                      hotlineError ? 'food-dining-hotline-error' : undefined
                    }
                  />

                  {hotlineError && (
                    <small
                      id="food-dining-hotline-error"
                      className="admin-error"
                    >
                      {hotlineError}
                    </small>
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
                    : selectedFoodDining
                      ? 'Update Food Dining'
                      : 'Add Food Dining'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && selectedFoodDining && (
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
            aria-labelledby="delete-food-dining-title"
          >
            <div className="food-dining-modal-header">
              <h2 id="delete-food-dining-title">
                Delete Food Dining?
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
                {' '}{selectedFoodDining.name ?? selectedFoodDining.Name}
              </strong>?
            </p>

            <p>This action cannot be undone.</p>

            {error && (
              <div className="admin-error" role="alert">{error}</div>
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
                onClick={confirmDeleteFoodDining}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Food Dining'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* FOOD DINING LIST */}
      <div className="food-dining-list-heading">
        <h2>All Food Dining</h2>
        <span>{foodDining.length} food dining outlets</span>
      </div>

      {loading ? (
        <p className="dashboard-message">Loading Food Dining...</p>
      ) : foodDining.length === 0 ? (
        <p className="dashboard-message">No Food Dining records found.</p>
      ) : (
        <div className="food-dining-grid">
          {foodDining.map((item) => {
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
                      {(item.hotlineNumber ?? item.HotlineNumber) || 'N/A'}
                    </span>
                  </div>

                  <div className="food-dining-card-actions">
                    <button
                      type="button"
                      className="admin-primary-button"
                      onClick={() => handleEditFoodDining(item)}
                    >
                      Edit Food Dining
                    </button>

                    <button
                      type="button"
                      className="admin-delete-button"
                      onClick={() => handleDeleteFoodDining(item)}
                    >
                      Delete Food Dining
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

export default FoodDiningManagement