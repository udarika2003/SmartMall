
import { useEffect, useState } from 'react'
import api from '../services/api'

function AuditLogs({ ownerView = false }) {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadActivities = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await api.get('/audit-logs', {
          params: {
            page: 1,
            pageSize: 100
          }
        })

        setActivities(response.data.logs || [])
      } catch (err) {
        console.error('Audit logs error:', err)

        setError(
          err.response?.data?.message ||
          'Failed to load audit logs.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadActivities()
  }, [])

  const formatDate = (date) => {
    if (!date) return '-'

    return new Date(date).toLocaleString()
  }

  const getActionLabel = (action) => {
    const labels = {
      FacilityCreated: 'Facility Created',
      FacilityUpdated: 'Facility Updated',
      FacilityDeleted: 'Facility Deleted',

      ShopCreated: 'Shop Created',
      ShopUpdated: 'Shop Updated',
      ShopDeleted: 'Shop Deleted',

      FoodDiningCreated: 'Food & Dining Created',
      FoodDiningUpdated: 'Food & Dining Updated',
      FoodDiningDeleted: 'Food & Dining Deleted',

      EntertainmentCreated: 'Entertainment Created',
      EntertainmentUpdated: 'Entertainment Updated',
      EntertainmentDeleted: 'Entertainment Deleted',

      CategoryCreated: 'Category Created',
      CategoryUpdated: 'Category Updated',
      CategoryDeleted: 'Category Deleted',

      PromotionCreated: 'Promotion Created',
      PromotionUpdated: 'Promotion Updated',
      PromotionDeleted: 'Promotion Deleted',

      AdminUpdated: 'Admin Updated',
      RoleDeleted: 'Role Deleted',
      RolePermissionsSeeded: 'Role Permissions Seeded'
    }

    return labels[action] || action || '-'
  }

  return (
    <main className="dashboard-content">

      <div className="admin-page-header">
        <div>
          <h1 className="dashboard-title">
            {ownerView ? 'Owner Audit Logs' : 'Audit Logs'}
          </h1>

          <p className="dashboard-subtitle">
            {ownerView
              ? 'View administrator activities and monitor mall operations.'
              : 'Monitor administrator activities and system changes.'}
          </p>
        </div>

        <span className="audit-count">
          {activities.length} Recent Activities
        </span>
      </div>

      {error && (
        <p className="admin-error">{error}</p>
      )}

      {loading ? (
        <p className="dashboard-message">
          Loading audit logs...
        </p>
      ) : activities.length === 0 ? (
        <p className="dashboard-message">
          No audit activities found.
        </p>
      ) : (
        <div className="admin-table-container">
          <table className="admin-table">

            <thead>
              <tr>
                <th>Admin</th>
                <th>Action</th>
                <th>Entity Type</th>
                <th>Entity ID</th>
                <th>Details</th>
                <th>Date & Time</th>
              </tr>
            </thead>

            <tbody>
              {activities.map(activity => (
                <tr key={activity.id}>
                  <td>
                    <strong>
                      {activity.adminName || 'Unknown Admin'}
                    </strong>
                  </td>

                  <td>
                    {getActionLabel(activity.action)}
                  </td>

                  <td>{activity.entityType || '-'}</td>

                  <td>{activity.entityId ?? '-'}</td>

                  <td>{activity.details || '-'}</td>

                  <td>{formatDate(activity.createdAt)}</td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>
      )}

    </main>
  )
}

export default AuditLogs
