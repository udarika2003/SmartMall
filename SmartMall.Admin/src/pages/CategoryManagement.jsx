
import { useEffect, useState } from 'react'
import api from '../services/api'
import '../styles/CategoryManagement.css'

const initialForm = {
  name: '',
  categoryType: ''
}

const categoryTypes = [
  { value: 'shop', label: 'Shop' },
  { value: 'food dining', label: 'Food Dining' },
  { value: 'entertainment', label: 'Entertainment' }
]

// Supports normal arrays and common API wrapper formats
const getArray = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.$values)) return data.$values
  return []
}

const getErrorMessage = (err, fallback) => {
  return (
    err.response?.data?.message ||
    err.response?.data?.title ||
    err.message ||
    fallback
  )
}

function CategoryManagement() {
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(initialForm)

  const [selectedCategory, setSelectedCategory] = useState(null)

  const [showForm, setShowForm] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Fetch active categories
  const fetchCategories = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/categories')

      setCategories(getArray(response.data))
    } catch (err) {
      setError(
        getErrorMessage(err, 'Failed to load categories.')
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  // Open Add Category popup
  const handleAddCategory = () => {
    setSelectedCategory(null)
    setForm({ ...initialForm })
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Open Edit Category popup
  const handleEditCategory = (category) => {
    setSelectedCategory(category)

    setForm({
      name: category.name ?? category.Name ?? '',
      categoryType: (
        category.categoryType ?? category.CategoryType ?? ''
      ).toLowerCase()
    })

    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Close Add/Edit popup
  const handleCancel = () => {
    if (saving) return

    setShowForm(false)
    setSelectedCategory(null)
    setForm({ ...initialForm })
    setError('')
  }

  // Create or Update Category
  const handleSubmit = async (e) => {
    e.preventDefault()

    const name = form.name.trim()
    const categoryType = form.categoryType.trim()

    if (!name || !categoryType) {
      setError('Category name and category type are required.')
      return
    }

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const categoryData = {
        name,
        categoryType
      }

      if (selectedCategory) {
        const categoryId =
          selectedCategory.id ?? selectedCategory.Id

        await api.put(
          `/categories/${categoryId}`,
          categoryData
        )

        setSuccess('Category updated successfully!')
      } else {
        await api.post('/categories', categoryData)

        setSuccess('Category created successfully!')
      }

      setShowForm(false)
      setSelectedCategory(null)
      setForm({ ...initialForm })

      await fetchCategories()
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Something went wrong. Please try again.'
        )
      )
    } finally {
      setSaving(false)
    }
  }

  // Open Delete confirmation popup
  const handleDeleteCategory = (category) => {
    setSelectedCategory(category)
    setError('')
    setSuccess('')
    setShowDeleteModal(true)
  }

  // Cancel Delete
  const handleCancelDelete = () => {
    if (deleting) return

    setShowDeleteModal(false)
    setSelectedCategory(null)
    setError('')
  }

  // Confirm Delete Category
  const confirmDeleteCategory = async () => {
    if (!selectedCategory) return

    const categoryId =
      selectedCategory.id ?? selectedCategory.Id

    try {
      setDeleting(true)
      setError('')
      setSuccess('')

      await api.delete(`/categories/${categoryId}`)

      setShowDeleteModal(false)
      setSelectedCategory(null)
      setSuccess('Category deleted successfully!')

      await fetchCategories()
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Failed to delete category. Please try again.'
        )
      )
    } finally {
      setDeleting(false)
    }
  }

  // Get category type display name
  const getCategoryTypeName = (type) => {
    const normalizedType = String(type ?? '').toLowerCase()

    const categoryType = categoryTypes.find(
      (item) => item.value === normalizedType
    )

    return categoryType?.label || type || 'N/A'
  }

  return (
    <div className="dashboard-content category-management">

      {/* PAGE HEADER */}
      <div className="admin-page-header">
        <div>
          <h1 className="dashboard-title">
            Category Management
          </h1>

          <p className="dashboard-subtitle">
            View, add, update and manage mall categories.
          </p>
        </div>

        <div className="category-header-actions">
          <button
            type="button"
            className="create-admin-button"
            onClick={handleAddCategory}
          >
            + Add New Category
          </button>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}
      {success && (
        <p className="admin-success" role="status">
          {success}
        </p>
      )}

      {/* PAGE ERROR */}
      {error && !showForm && !showDeleteModal && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {/* ADD / EDIT CATEGORY POPUP */}
      {showForm && (
        <div
          className="category-modal-overlay"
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
            className="category-form-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-modal-title"
          >
            <div className="category-modal-header">
              <h2 id="category-modal-title">
                {selectedCategory
                  ? 'Edit Category'
                  : 'Add New Category'}
              </h2>

              <button
                type="button"
                className="category-modal-close"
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
                  className="admin-error category-form-error"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <div className="category-form-grid">

                {/* CATEGORY NAME */}
                <div className="category-form-group">
                  <label htmlFor="category-name">
                    Category Name *
                  </label>

                  <input
                    id="category-name"
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter category name"
                    maxLength={100}
                    required
                  />
                </div>

                {/* CATEGORY TYPE */}
                <div className="category-form-group">
                  <label htmlFor="category-type">
                    Category Type *
                  </label>

                  <select
                    id="category-type"
                    name="categoryType"
                    value={form.categoryType}
                    onChange={handleChange}
                    required
                  >
                    <option value="">
                      Select Category Type
                    </option>

                    {categoryTypes.map((type) => (
                      <option
                        key={type.value}
                        value={type.value}
                      >
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              <p className="category-form-note">
                Category names must be unique across Shop,
                Food Dining and Entertainment.
              </p>

              {/* FORM BUTTONS */}
              <div className="category-form-actions">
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
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : selectedCategory
                      ? 'Update Category'
                      : 'Add Category'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* DELETE CONFIRMATION POPUP */}
      {showDeleteModal && selectedCategory && (
        <div
          className="category-modal-overlay"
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
            className="category-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
          >
            <div className="category-modal-header">
              <h2 id="delete-category-title">
                Delete Category?
              </h2>

              <button
                type="button"
                className="category-modal-close"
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
                {selectedCategory.name ??
                  selectedCategory.Name}
              </strong>
              ?
            </p>

            <p>
              This category will be soft deleted.
            </p>

            {error && (
              <div className="admin-error" role="alert">
                {error}
              </div>
            )}

            <div className="category-form-actions">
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
                onClick={confirmDeleteCategory}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Category'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* CATEGORY LIST */}
      <div className="category-list-heading">
        <h2>All Categories</h2>

        <span>
          {categories.length} categories
        </span>
      </div>

      {loading ? (
        <p className="dashboard-message">
          Loading categories...
        </p>
      ) : categories.length === 0 ? (
        <p className="dashboard-message">
          No categories found. Add your first category.
        </p>
      ) : (
        <div className="category-table-wrapper">
          <table className="category-table">
            <thead>
              <tr>
                <th>Category ID</th>
                <th>Category Name</th>
                <th>Category Type</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {categories.map((category) => {
                const categoryId =
                  category.id ?? category.Id

                const categoryName =
                  category.name ?? category.Name

                const categoryType =
                  category.categoryType ??
                  category.CategoryType

                return (
                  <tr key={categoryId}>
                    <td>#{categoryId}</td>

                    <td className="category-name-cell">
                      {categoryName}
                    </td>

                    <td>
                      <span
                        className={`category-type-badge category-type-${String(
                          categoryType
                        ).toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        {getCategoryTypeName(categoryType)}
                      </span>
                    </td>

                    <td>
                      <div className="category-table-actions">
                        <button
                          type="button"
                          className="admin-primary-button"
                          onClick={() =>
                            handleEditCategory(category)
                          }
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="admin-delete-button"
                          onClick={() =>
                            handleDeleteCategory(category)
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default CategoryManagement
