
import { useEffect, useState } from 'react'
import api from '../services/api'
import '../styles/ShopsManagement.css'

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

// Convert database time values into readable 12-hour format.
// Supports: 9.00, 22.00, 09:00, 21:00, 09.00 AM, 09:00 PM
const formatTime = (value) => {
  if (!value) return 'N/A'

  const time = String(value).trim().toUpperCase()

  // 12-hour format: 09.00 AM, 09:00 PM, 9.00AM
  const twelveHourMatch = time.match(
    /^(\d{1,2})[:.](\d{2})(?::\d{2})?\s*(AM|PM)$/
  )

  if (twelveHourMatch) {
    const hours = Number(twelveHourMatch[1])
    const minutes = Number(twelveHourMatch[2])
    const period = twelveHourMatch[3]

    if (hours < 1 || hours > 12 || minutes > 59) {
      return 'N/A'
    }

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`
  }

  // 24-hour format: 09:00, 21:00, 9.00, 22.00
  const twentyFourHourMatch = time.match(
    /^(\d{1,2})[:.](\d{2})(?::\d{2})?$/
  )

  if (twentyFourHourMatch) {
    const hours = Number(twentyFourHourMatch[1])
    const minutes = Number(twentyFourHourMatch[2])

    if (hours > 23 || minutes > 59) {
      return 'N/A'
    }

    const period = hours >= 12 ? 'PM' : 'AM'
    const displayHours = hours % 12 || 12

    return `${String(displayHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`
  }

  return 'N/A'
}

// Convert database time values into the format required by HTML time inputs.
// HTML input type="time" requires HH:mm.
const normalizeTime = (value) => {
  if (!value) return ''

  const time = String(value).trim().toUpperCase()

  // 24-hour formats: 09:00, 21:00, 9.00, 22.00
  const twentyFourHourMatch = time.match(
    /^(\d{1,2})[:.](\d{2})(?::\d{2})?$/
  )

  if (twentyFourHourMatch) {
    const hours = Number(twentyFourHourMatch[1])
    const minutes = Number(twentyFourHourMatch[2])

    if (hours > 23 || minutes > 59) return ''

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
  }

  // 12-hour formats: 09.00 AM, 09:00 PM, 9.00PM
  const twelveHourMatch = time.match(
    /^(\d{1,2})[:.](\d{2})\s*(AM|PM)$/
  )

  if (twelveHourMatch) {
    let hours = Number(twelveHourMatch[1])
    const minutes = Number(twelveHourMatch[2])
    const period = twelveHourMatch[3]

    if (hours < 1 || hours > 12 || minutes > 59) return ''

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

// Supports normal arrays and common API wrapper formats
const getArray = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.$values)) return data.$values

  return []
}

function ShopsManagement() {
  const [shops, setShops] = useState([])
  const [categories, setCategories] = useState([])
  const [mapNodes, setMapNodes] = useState([])

  const [form, setForm] = useState(initialForm)
  const [showForm, setShowForm] = useState(false)
  const [selectedShop, setSelectedShop] = useState(null)

  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [hotlineError, setHotlineError] = useState('')

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Fetch all shops
  const fetchShops = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/shops')
      setShops(getArray(response.data))
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Failed to load shops. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Fetch Shop categories only
  const fetchShopCategories = async () => {
    try {
      const response = await api.get('/categories')
      const allCategories = getArray(response.data)

      const shopCategories = allCategories.filter((category) => {
        const type = String(
          category.categoryType ?? category.CategoryType ?? ''
        ).trim().toLowerCase()

        return type === 'shop'
      })

      setCategories(shopCategories)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Failed to load Shop categories.'
      )
    }
  }

  // Fetch Map Nodes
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
    fetchShops()
    fetchShopCategories()
    fetchMapNodes()
  }, [])

  // Clean up temporary preview URLs
  useEffect(() => {
    return () => {
      if (imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview)
      }
    }
  }, [imagePreview])

  // Handle input changes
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

  // Open Add Shop popup
  const handleAddShop = () => {
    setSelectedShop(null)
    setForm({ ...initialForm })
    setSelectedImage(null)
    setImagePreview('')
    setError('')
    setSuccess('')
    setHotlineError('')
    setShowForm(true)
  }

  // Open Edit Shop popup
  const handleEditShop = (shop) => {
    const existingImage = shop.imageUrl ?? shop.ImageUrl ?? ''

    setSelectedShop(shop)

    setForm({
      name: shop.name ?? shop.Name ?? '',
      description: shop.description ?? shop.Description ?? '',
      imageUrl: existingImage,
      unitNumber: shop.unitNumber ?? shop.UnitNumber ?? '',
      floorId: String(shop.floorId ?? shop.FloorId ?? ''),
      categoryId: String(shop.categoryId ?? shop.CategoryId ?? ''),
      mapNodeId: String(shop.mapNodeId ?? shop.MapNodeId ?? ''),
      openTime: normalizeTime(shop.openTime ?? shop.OpenTime),
      closeTime: normalizeTime(shop.closeTime ?? shop.CloseTime),
      hotlineNumber: shop.hotlineNumber ?? shop.HotlineNumber ?? ''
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
    setSelectedShop(null)
    setForm({ ...initialForm })
    setSelectedImage(null)
    setImagePreview('')
    setError('')
    setHotlineError('')
  }

  // Upload image to Admin API
  const uploadShopImage = async (file) => {
    const imageData = new FormData()
    imageData.append('File', file)

    const response = await api.post(
      '/shops/upload-image',
      imageData
    )

    const imageUrl =
      response.data.imageUrl ?? response.data.ImageUrl

    if (!imageUrl) {
      throw new Error('Image uploaded but URL was not returned.')
    }

    return imageUrl
  }

  // Add or Update Shop
  const handleSubmit = async (e) => {
    e.preventDefault()

    const hotlineValidationError = validateHotline(
      form.hotlineNumber
    )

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
        imageUrl = await uploadShopImage(selectedImage)
      }

      const shopData = {
        name: form.name.trim(),
        description: form.description.trim(),
        imageUrl,
        unitNumber: form.unitNumber.trim(),
        floorId: Number(form.floorId),
        categoryId: Number(form.categoryId),
        mapNodeId: form.mapNodeId
          ? Number(form.mapNodeId)
          : null,

        // HTML time input returns HH:mm.
        // Backend converts this to hh.mm AM/PM before saving.
        openTime: form.openTime || null,
        closeTime: form.closeTime || null,

        hotlineNumber: form.hotlineNumber.trim()
      }

      if (selectedShop) {
        const shopId = selectedShop.id ?? selectedShop.Id

        await api.put(`/shops/${shopId}`, shopData)

        setSuccess('Shop updated successfully!')
      } else {
        await api.post('/shops', shopData)

        setSuccess('Shop added successfully!')
      }

      await fetchShops()

      setShowForm(false)
      setSelectedShop(null)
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
  const handleDeleteShop = (shop) => {
    setSelectedShop(shop)
    setError('')
    setSuccess('')
    setShowDeleteModal(true)
  }

  // Cancel Delete
  const handleCancelDelete = () => {
    if (deleting) return

    setShowDeleteModal(false)
    setSelectedShop(null)
    setError('')
  }

  // Confirm Delete Shop
  const confirmDeleteShop = async () => {
    if (!selectedShop) return

    const shopId = selectedShop.id ?? selectedShop.Id

    try {
      setDeleting(true)
      setError('')
      setSuccess('')

      await api.delete(`/shops/${shopId}`)

      setShowDeleteModal(false)
      setSelectedShop(null)
      setSuccess('Shop deleted successfully!')

      await fetchShops()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.title ||
        'Failed to delete shop. Please try again.'
      )
    } finally {
      setDeleting(false)
    }
  }

  // Filter Map Nodes according to selected Floor
  const filteredMapNodes = mapNodes.filter((node) => {
    if (!form.floorId) return true

    const nodeFloorId = node.floorId ?? node.FloorId

    return Number(nodeFloorId) === Number(form.floorId)
  })

  // Get category name for Shop cards
  const getCategoryName = (categoryId) => {
    const category = categories.find(
      (item) =>
        Number(item.id ?? item.Id) === Number(categoryId)
    )

    return category
      ? category.name ?? category.Name
      : `Category ID: ${categoryId ?? 'N/A'}`
  }

  // Get Map Node name for Shop cards
  const getMapNodeName = (mapNodeId) => {
    if (!mapNodeId) return 'Not assigned'

    const node = mapNodes.find(
      (item) =>
        Number(item.id ?? item.Id) === Number(mapNodeId)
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
            Shops Management
          </h1>

          <p className="dashboard-subtitle">
            View, add and update shopping mall stores.
          </p>
        </div>

        <div className="shops-header-actions">
          <button
            type="button"
            className="create-admin-button"
            onClick={handleAddShop}
          >
            + Add New Shop
          </button>
        </div>
      </div>

      {success && (
        <p className="admin-success">{success}</p>
      )}

      {error && !showForm && !showDeleteModal && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {/* ADD / EDIT SHOP POPUP */}
      {showForm && (
        <div
          className="shop-modal-overlay"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !saving
            ) {
              handleCancel()
            }
          }}
        >
          <section
            className="shop-form-section"
            role="dialog"
            aria-modal="true"
            aria-labelledby="shop-modal-title"
          >
            <div className="shop-modal-header">
              <h2 id="shop-modal-title">
                {selectedShop ? 'Edit Shop' : 'Add New Shop'}
              </h2>

              <button
                type="button"
                className="shop-modal-close"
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
                  className="admin-error shop-form-error"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <div className="shop-form-grid">

                {/* SHOP NAME */}
                <div className="shop-form-group">
                  <label htmlFor="shop-name">
                    Shop Name *
                  </label>

                  <input
                    id="shop-name"
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter shop name"
                    maxLength={150}
                    required
                  />
                </div>

                {/* UNIT NUMBER */}
                <div className="shop-form-group">
                  <label htmlFor="shop-unit">
                    Unit Number *
                  </label>

                  <input
                    id="shop-unit"
                    type="text"
                    name="unitNumber"
                    value={form.unitNumber}
                    onChange={handleChange}
                    placeholder="Example: G-12"
                    required
                  />
                </div>

                {/* DESCRIPTION */}
                <div className="shop-form-group shop-description-group">
                  <label htmlFor="shop-description">
                    Description
                  </label>

                  <textarea
                    id="shop-description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Enter shop description"
                    rows={3}
                    maxLength={1000}
                  />
                </div>

                {/* SHOP IMAGE */}
                <div className="shop-form-group">
                  <label htmlFor="shop-image">
                    Shop Image
                  </label>

                  <input
                    id="shop-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                  />

                  <small>
                    JPG, PNG or WEBP. Maximum 5 MB.
                  </small>

                  {imagePreview && (
                    <div className="shop-image-preview">
                      <img
                        src={imagePreview}
                        alt="Shop preview"
                        style={{
                          width: '100%',
                          maxWidth: '250px',
                          height: '150px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          marginTop: '10px'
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
                <div className="shop-form-group">
                  <label htmlFor="shop-floor">
                    Floor ID *
                  </label>

                  <input
                    id="shop-floor"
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

                {/* SHOP CATEGORY */}
                <div className="shop-form-group">
                  <label htmlFor="shop-category">
                    Shop Category *
                  </label>

                  <select
                    id="shop-category"
                    name="categoryId"
                    value={form.categoryId}
                    onChange={handleChange}
                    required
                  >
                    <option value="">
                      Select Shop Category
                    </option>

                    {categories.map((category) => {
                      const categoryId =
                        category.id ?? category.Id

                      const categoryName =
                        category.name ?? category.Name

                      return (
                        <option
                          key={categoryId}
                          value={categoryId}
                        >
                          {categoryName}
                        </option>
                      )
                    })}
                  </select>

                  {categories.length === 0 && (
                    <small>
                      No Shop categories available.
                      Check Category Type = Shop.
                    </small>
                  )}
                </div>

                {/* MAP NODE */}
                <div className="shop-form-group">
                  <label htmlFor="shop-map-node">
                    Map Node
                  </label>

                  <select
                    id="shop-map-node"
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
                        <option
                          key={nodeId}
                          value={nodeId}
                        >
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

                  {form.floorId &&
                    filteredMapNodes.length === 0 && (
                      <small>
                        No Map Nodes found for this Floor ID.
                      </small>
                    )}
                </div>

                {/* OPENING TIME */}
                <div className="shop-form-group">
                  <label htmlFor="shop-open-time">
                    Opening Time
                  </label>

                  <input
                    id="shop-open-time"
                    type="time"
                    name="openTime"
                    value={form.openTime}
                    onChange={handleChange}
                  />
                </div>

                {/* CLOSING TIME */}
                <div className="shop-form-group">
                  <label htmlFor="shop-close-time">
                    Closing Time
                  </label>

                  <input
                    id="shop-close-time"
                    type="time"
                    name="closeTime"
                    value={form.closeTime}
                    onChange={handleChange}
                  />
                </div>

                {/* HOTLINE */}
                <div className="shop-form-group">
                  <label htmlFor="shop-hotline">
                    Hotline Number
                  </label>

                  <input
                    id="shop-hotline"
                    type="tel"
                    name="hotlineNumber"
                    value={form.hotlineNumber}
                    onChange={handleChange}
                    placeholder="0771234567 or +94771234567"
                    maxLength={12}
                    aria-invalid={Boolean(hotlineError)}
                    aria-describedby={
                      hotlineError
                        ? 'shop-hotline-error'
                        : undefined
                    }
                  />

                  {hotlineError && (
                    <small
                      id="shop-hotline-error"
                      className="admin-error"
                    >
                      {hotlineError}
                    </small>
                  )}
                </div>

              </div>

              {/* FORM BUTTONS */}
              <div className="shop-form-actions">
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
                    : selectedShop
                      ? 'Update Shop'
                      : 'Add Shop'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && selectedShop && (
        <div
          className="shop-modal-overlay"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !deleting
            ) {
              handleCancelDelete()
            }
          }}
        >
          <section
            className="shop-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-shop-title"
          >
            <div className="shop-modal-header">
              <h2 id="delete-shop-title">
                Delete Shop?
              </h2>

              <button
                type="button"
                className="shop-modal-close"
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
                {' '}
                {selectedShop.name ?? selectedShop.Name}
              </strong>
              ?
            </p>

            <p>This action cannot be undone.</p>

            {error && (
              <div className="admin-error" role="alert">
                {error}
              </div>
            )}

            <div className="shop-form-actions">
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
                onClick={confirmDeleteShop}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Shop'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* SHOPS LIST */}
      <div className="shops-list-heading">
        <h2>All Shops</h2>
        <span>{shops.length} shops</span>
      </div>

      {loading ? (
        <p className="dashboard-message">
          Loading shops...
        </p>
      ) : shops.length === 0 ? (
        <p className="dashboard-message">
          No shops found.
        </p>
      ) : (
        <div className="shops-grid">
          {shops.map((shop) => {
            const shopId = shop.id ?? shop.Id
            const shopName = shop.name ?? shop.Name
            const imageUrl = shop.imageUrl ?? shop.ImageUrl

            return (
              <div className="shop-card" key={shopId}>
                {imageUrl && (
                  <img
                    className="shop-image"
                    src={imageUrl}
                    alt={shopName}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                )}

                <div className="shop-card-content">
                  <h2>{shopName}</h2>

                  <p>
                    {(shop.description ?? shop.Description) ||
                      'No description available.'}
                  </p>

                  <div className="shop-details">
                    <span>
                      <strong>Unit:</strong>{' '}
                      {shop.unitNumber ?? shop.UnitNumber ?? 'N/A'}
                    </span>

                    <span>
                      <strong>Floor ID:</strong>{' '}
                      {shop.floorId ?? shop.FloorId ?? 'N/A'}
                    </span>

                    <span>
                      <strong>Category:</strong>{' '}
                      {getCategoryName(
                        shop.categoryId ?? shop.CategoryId
                      )}
                    </span>

                    <span>
                      <strong>Map Node:</strong>{' '}
                      {getMapNodeName(
                        shop.mapNodeId ?? shop.MapNodeId
                      )}
                    </span>

                    <span>
                      <strong>Opening:</strong>{' '}
                      {formatTime(
                        shop.openTime ?? shop.OpenTime
                      )}
                    </span>

                    <span>
                      <strong>Closing:</strong>{' '}
                      {formatTime(
                        shop.closeTime ?? shop.CloseTime
                      )}
                    </span>

                    <span>
                      <strong>Hotline:</strong>{' '}
                      {(shop.hotlineNumber ?? shop.HotlineNumber) ||
                        'N/A'}
                    </span>
                  </div>

                  <div className="shop-card-actions">
                    <button
                      type="button"
                      className="admin-primary-button"
                      onClick={() => handleEditShop(shop)}
                    >
                      Edit Shop
                    </button>

                    <button
                      type="button"
                      className="admin-delete-button"
                      onClick={() => handleDeleteShop(shop)}
                    >
                      Delete Shop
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

export default ShopsManagement
