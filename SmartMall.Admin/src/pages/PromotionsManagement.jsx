

import { useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import '../styles/PromotionsManagement.css'

const emptyForm = {
  title: '',
  description: '',
  validFrom: '',
  validUntil: '',
  isActive: true,
  categoryId: '',
  businessType: '',
  businessId: ''
}

const getArray = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.data)) return data.data

  const keys = [
    'promotions',
    'shops',
    'foodDining',
    'foodDinings',
    'entertainment',
    'categories',
    'items',
    'results'
  ]

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key]
  }

  if (Array.isArray(data?.data?.items)) return data.data.items
  if (Array.isArray(data?.data?.results)) return data.data.results

  return []
}

const getBusinessImage = (business) =>
  business?.imageUrl ||
  business?.ImageUrl ||
  business?.iconUrl ||
  null

const getBusinessName = (business) =>
  business?.name ||
  business?.businessName ||
  business?.shopName ||
  business?.title ||
  'Unnamed business'

const formatDate = (value) => {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  // Convert UTC date to local datetime input value
  const offset = date.getTimezoneOffset()
  const localDate = new Date(date.getTime() - offset * 60000)

  return localDate.toISOString().slice(0, 16)
}

const formatDateTime = (value) => {
  if (!value) return '-'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  })
}

const getDeletedBy = (promotion) =>
  promotion?.deletedBy ||
  promotion?.DeletedBy ||
  'Unknown'

const getDeletedAt = (promotion) =>
  promotion?.deletedAt ||
  promotion?.DeletedAt ||
  null

const getDeletionReason = (promotion) =>
  promotion?.deletionReason ||
  promotion?.DeletionReason ||
  'No reason provided'

function PromotionsManagement({ canManage = false }) {
  const [promotions, setPromotions] = useState([])
  const [history, setHistory] = useState([])

  const [categories, setCategories] = useState([])
  const [shops, setShops] = useState([])
  const [foodDining, setFoodDining] = useState([])
  const [entertainment, setEntertainment] = useState([])

  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)

  const [showForm, setShowForm] = useState(false)
  const [showHistory, setShowHistory] = useState(false)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const businessOptions = useMemo(() => {
    switch (form.businessType) {
      case 'shop':
        return shops

      case 'food':
        return foodDining

      case 'entertainment':
        return entertainment

      default:
        return []
    }
  }, [form.businessType, shops, foodDining, entertainment])

  const selectedBusiness = businessOptions.find(
    item => String(item.id) === String(form.businessId)
  )

  const loadPromotions = async () => {
    const response = await api.get('/promotions')
    setPromotions(getArray(response.data))
  }

  const loadHistory = async () => {
    const response = await api.get('/promotions/history')
    setHistory(getArray(response.data))
  }

  const loadData = async () => {
    setLoading(true)
    setError('')

    try {
      const results = await Promise.allSettled([
        api.get('/promotions'),
        api.get('/categories'),
        api.get('/shops'),
        api.get('/food-dining'),
        api.get('/entertainment')
      ])

      const [
        promotionResult,
        categoryResult,
        shopResult,
        diningResult,
        entertainmentResult
      ] = results

      if (promotionResult.status === 'fulfilled') {
        setPromotions(getArray(promotionResult.value.data))
      } else {
        throw promotionResult.reason
      }

      if (categoryResult.status === 'fulfilled') {
        setCategories(getArray(categoryResult.value.data))
      }

      if (shopResult.status === 'fulfilled') {
        setShops(getArray(shopResult.value.data))
      }

      if (diningResult.status === 'fulfilled') {
        setFoodDining(getArray(diningResult.value.data))
      }

      if (entertainmentResult.status === 'fulfilled') {
        setEntertainment(getArray(entertainmentResult.value.data))
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load promotions. Please check your API connection and permissions.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
    setError('')
  }

  const openCreateForm = () => {
    resetForm()
    setSuccess('')
    setShowForm(true)
  }

  const openEditForm = (promotion) => {
    let businessType = ''

    if (promotion.shopId) {
      businessType = 'shop'
    } else if (promotion.foodDiningId) {
      businessType = 'food'
    } else if (promotion.entertainmentId) {
      businessType = 'entertainment'
    }

    const businessId =
      promotion.shopId ||
      promotion.foodDiningId ||
      promotion.entertainmentId ||
      ''

    setForm({
      title: promotion.title || '',
      description: promotion.description || '',
      validFrom: formatDate(promotion.validFrom),
      validUntil: formatDate(promotion.validUntil),
      isActive: Boolean(promotion.isActive),
      categoryId: promotion.categoryId || '',
      businessType,
      businessId: businessId ? String(businessId) : ''
    })

    setEditingId(promotion.id)
    setShowForm(true)
    setShowHistory(false)

    setError('')
    setSuccess('')
  }

  const handleBusinessTypeChange = (value) => {
    setForm(previous => ({
      ...previous,
      businessType: value,
      businessId: ''
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.title.trim() || !form.description.trim()) {
      setError('Please enter the promotion title and description.')
      return
    }

    if (!form.categoryId) {
      setError('Please select a category.')
      return
    }

    if (
      form.validFrom &&
      form.validUntil &&
      new Date(form.validUntil) < new Date(form.validFrom)
    ) {
      setError('Valid Until date must be after Valid From date.')
      return
    }

    if (form.businessType && !form.businessId) {
      setError('Please select a business.')
      return
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),

      validFrom: form.validFrom
        ? new Date(form.validFrom).toISOString()
        : null,

      validUntil: form.validUntil
        ? new Date(form.validUntil).toISOString()
        : null,

      isActive: form.isActive,

      categoryId: Number(form.categoryId),

      shopId: form.businessType === 'shop'
        ? Number(form.businessId)
        : null,

      foodDiningId: form.businessType === 'food'
        ? Number(form.businessId)
        : null,

      entertainmentId: form.businessType === 'entertainment'
        ? Number(form.businessId)
        : null,

      storeName: selectedBusiness
        ? getBusinessName(selectedBusiness)
        : null,

      mapNodeId: selectedBusiness?.mapNodeId ?? null
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      if (editingId) {
        await api.put(`/promotions/${editingId}`, payload)
        setSuccess('Promotion updated successfully.')
      } else {
        await api.post('/promotions', payload)
        setSuccess('Promotion created successfully.')
      }

      setForm(emptyForm)
      setEditingId(null)
      setShowForm(false)

      await loadPromotions()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.title ||
        'Unable to save promotion.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (promotion) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${promotion.title}"?`
    )

    if (!confirmed) return

    const reason = window.prompt(
      'Enter a deletion reason (optional):'
    ) || ''

    setError('')
    setSuccess('')

    try {
      await api.delete(`/promotions/${promotion.id}`, {
        data: {
          deletionReason: reason
        }
      })

      setSuccess('Promotion deleted successfully.')

      await loadPromotions()

      if (showHistory) {
        await loadHistory()
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete promotion.'
      )
    }
  }

  const openHistory = async () => {
    setShowHistory(true)
    setShowForm(false)

    setError('')
    setSuccess('')

    setLoading(true)

    try {
      await loadHistory()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load deleted promotion history.'
      )
    } finally {
      setLoading(false)
    }
  }

  const closeHistory = () => {
    setShowHistory(false)
    setError('')
    setSuccess('')
  }

  const visiblePromotions = showHistory
    ? history
    : promotions

  return (
    <main className="promotions-page">

      {/* PAGE HEADER */}

      <div className="promotions-heading">
        <div>
          <h1>Promotions Management</h1>

          <p>
            Manage mall promotions and business offers.
          </p>
        </div>

        <div className="promotion-heading-actions">

          <button
            className={
              showHistory
                ? 'promotion-secondary-btn selected'
                : 'promotion-secondary-btn'
            }
            onClick={
              showHistory
                ? closeHistory
                : openHistory
            }
          >
            {showHistory
              ? 'Back to Promotions'
              : 'Deleted History'}
          </button>

          {canManage && !showHistory && (
            <button
              className="promotion-primary-btn"
              onClick={openCreateForm}
            >
              + Add Promotion
            </button>
          )}

        </div>
      </div>

      {/* ALERTS */}

      {error && (
        <div className="promotion-alert error">
          {error}
        </div>
      )}

      {success && (
        <div className="promotion-alert success">
          {success}
        </div>
      )}

      {/* CREATE / EDIT FORM */}

      {showForm && canManage && (

        <section className="promotion-form-card">

          <div className="promotion-form-heading">

            <div>
              <h2>
                {editingId
                  ? 'Edit Promotion'
                  : 'Create Promotion'}
              </h2>

              <p>
                Enter the offer details and select its related business.
              </p>
            </div>

            <button
              type="button"
              className="promotion-close-btn"
              onClick={resetForm}
            >
              ✕
            </button>

          </div>

          <form onSubmit={handleSubmit}>

            <div className="promotion-form-grid">

              <div className="promotion-field full">
                <label>Promotion Title *</label>

                <input
                  value={form.title}
                  onChange={e =>
                    setForm({
                      ...form,
                      title: e.target.value
                    })
                  }
                  placeholder="e.g. 20% OFF at Domino's Pizza"
                  required
                />
              </div>

              <div className="promotion-field full">
                <label>Description *</label>

                <textarea
                  value={form.description}
                  onChange={e =>
                    setForm({
                      ...form,
                      description: e.target.value
                    })
                  }
                  placeholder="Enter promotion details..."
                  rows="4"
                  required
                />
              </div>

              {/* CATEGORY */}

              <div className="promotion-field">
                <label>Category *</label>

                <select
                  value={form.categoryId}
                  onChange={e =>
                    setForm({
                      ...form,
                      categoryId: e.target.value
                    })
                  }
                  required
                >
                  <option value="">
                    Select category
                  </option>

                  {categories.map(category => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {category.name || category.categoryName}
                    </option>
                  ))}
                </select>
              </div>

              {/* BUSINESS TYPE */}

              <div className="promotion-field">
                <label>Business Type</label>

                <select
                  value={form.businessType}
                  onChange={e =>
                    handleBusinessTypeChange(e.target.value)
                  }
                >
                  <option value="">
                    No linked business
                  </option>

                  <option value="shop">
                    Shop
                  </option>

                  <option value="food">
                    Food & Dining
                  </option>

                  <option value="entertainment">
                    Entertainment
                  </option>
                </select>
              </div>

              {/* BUSINESS SELECT */}

              {form.businessType && (

                <div className="promotion-field full">
                  <label>Select Business</label>

                  <select
                    value={form.businessId}
                    onChange={e =>
                      setForm({
                        ...form,
                        businessId: e.target.value
                      })
                    }
                  >
                    <option value="">
                      Select business
                    </option>

                    {businessOptions.map(business => (
                      <option
                        key={business.id}
                        value={business.id}
                      >
                        {getBusinessName(business)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* BUSINESS IMAGE PREVIEW */}

              {form.businessType && (

                <div className="promotion-business-preview full">

                  {selectedBusiness ? (

                    <>
                      {getBusinessImage(selectedBusiness) ? (

                        <img
                          src={getBusinessImage(selectedBusiness)}
                          alt={getBusinessName(selectedBusiness)}
                        />

                      ) : (

                        <div className="promotion-no-image">
                          No Image
                        </div>

                      )}

                      <div>
                        <strong>
                          {getBusinessName(selectedBusiness)}
                        </strong>

                        <span>
                          Promotion image will use this business image.
                        </span>
                      </div>
                    </>

                  ) : (

                    <p>
                      Select a business to preview its image.
                    </p>

                  )}

                </div>
              )}

              {/* VALID FROM */}

              <div className="promotion-field">
                <label>Valid From</label>

                <input
                  type="datetime-local"
                  value={form.validFrom}
                  onChange={e =>
                    setForm({
                      ...form,
                      validFrom: e.target.value
                    })
                  }
                />
              </div>

              {/* VALID UNTIL */}

              <div className="promotion-field">
                <label>Valid Until</label>

                <input
                  type="datetime-local"
                  value={form.validUntil}
                  onChange={e =>
                    setForm({
                      ...form,
                      validUntil: e.target.value
                    })
                  }
                />
              </div>

              {/* ACTIVE STATUS */}

              <div className="promotion-field full">

                <label className="promotion-checkbox-label">

                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={e =>
                      setForm({
                        ...form,
                        isActive: e.target.checked
                      })
                    }
                  />

                  Active Promotion

                </label>

              </div>

            </div>

            {/* FORM BUTTONS */}

            <div className="promotion-form-actions">

              <button
                type="button"
                className="promotion-secondary-btn"
                onClick={resetForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="promotion-primary-btn"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Promotion'
                    : 'Create Promotion'}
              </button>

            </div>

          </form>

        </section>
      )}

      {/* PROMOTION LIST / DELETED HISTORY */}

      <section className="promotion-list-section">

        <div className="promotion-list-heading">

          <div>
            <h2>
              {showHistory
                ? 'Deleted Promotions'
                : 'All Promotions'}
            </h2>

            <p>
              {visiblePromotions.length} promotion(s)
            </p>
          </div>

        </div>

        {loading ? (

          <div className="promotion-empty">
            Loading promotions...
          </div>

        ) : visiblePromotions.length === 0 ? (

          <div className="promotion-empty">
            {showHistory
              ? 'No deleted promotions found.'
              : 'No promotions available. Create your first promotion.'}
          </div>

        ) : (

          <div className="promotion-table-wrapper">

            <table className="promotion-table">

              {/* TABLE HEADER */}

              <thead>
                <tr>

                  <th>Promotion</th>
                  <th>Business</th>
                  <th>Category</th>

                  {showHistory ? (

                    <>
                      <th>Deleted By</th>
                      <th>Deleted At</th>
                      <th>Deletion Reason</th>
                    </>

                  ) : (

                    <>
                      <th>Validity</th>
                      <th>Status</th>

                      {canManage && (
                        <th>Actions</th>
                      )}
                    </>

                  )}

                </tr>
              </thead>

              {/* TABLE BODY */}

              <tbody>

                {visiblePromotions.map(promotion => (

                  <tr key={promotion.id}>

                    {/* PROMOTION */}

                    <td>
                      <div className="promotion-table-item">

                        {promotion.imageUrl ? (

                          <img
                            src={promotion.imageUrl}
                            alt={promotion.title}
                          />

                        ) : (

                          <div className="promotion-table-no-image">
                            No Image
                          </div>

                        )}

                        <div>
                          <strong>
                            {promotion.title}
                          </strong>

                          <span>
                            {promotion.description}
                          </span>
                        </div>

                      </div>
                    </td>

                    {/* BUSINESS */}

                    <td>
                      {promotion.businessName ||
                        promotion.storeName ||
                        'Not linked'}
                    </td>

                    {/* CATEGORY */}

                    <td>
                      {promotion.categoryName || '-'}
                    </td>

                    {/* DELETED HISTORY */}

                    {showHistory ? (

                      <>

                        <td>
                          <span className="promotion-deleted-by">
                            {getDeletedBy(promotion)}
                          </span>
                        </td>

                        <td>
                          <span className="promotion-deleted-date">
                            {formatDateTime(
                              getDeletedAt(promotion)
                            )}
                          </span>
                        </td>

                        <td>
                          <span className="promotion-deletion-reason">
                            {getDeletionReason(promotion)}
                          </span>
                        </td>

                      </>

                    ) : (

                      <>

                        {/* VALIDITY */}

                        <td>
                          <span>
                            {promotion.validFrom
                              ? new Date(
                                  promotion.validFrom
                                ).toLocaleDateString()
                              : '-'}
                          </span>

                          <span>
                            to {promotion.validUntil
                              ? new Date(
                                  promotion.validUntil
                                ).toLocaleDateString()
                              : '-'}
                          </span>
                        </td>

                        {/* STATUS */}

                        <td>
                          <span
                            className={
                              promotion.isActive
                                ? 'promotion-status active'
                                : 'promotion-status inactive'
                            }
                          >
                            {promotion.isActive
                              ? 'Active'
                              : 'Inactive'}
                          </span>
                        </td>

                        {/* ACTIONS */}

                        {canManage && (

                          <td>
                            <div className="promotion-row-actions">

                              <button
                                className="promotion-edit-btn"
                                onClick={() =>
                                  openEditForm(promotion)
                                }
                              >
                                Edit
                              </button>

                              <button
                                className="promotion-delete-btn"
                                onClick={() =>
                                  handleDelete(promotion)
                                }
                              >
                                Delete
                              </button>

                            </div>
                          </td>

                        )}

                      </>

                    )}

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

export default PromotionsManagement
