

import { useEffect, useState } from 'react'
import api from '../../services/api'
import '../../styles/OwnerDashboard.css'

function OwnerDashboard({ admin }) {
  const [summary, setSummary] = useState(null)
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [summaryResponse, activityResponse] = await Promise.all([
          api.get('/dashboard/summary'),
          api.get('/dashboard/recent-activities')
        ])

        setSummary(summaryResponse.data)

        const data = activityResponse.data
        setActivities(
          Array.isArray(data) ? data : data?.activities || []
        )
      } catch (err) {
        if (err.response?.status === 401) {
          setError('Your session has expired. Please log in again.')
        } else if (err.response?.status === 403) {
          setError('You do not have permission to view the dashboard.')
        } else {
          setError(
            err.response?.data?.message ||
            'Unable to load dashboard data.'
          )
        }
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  if (loading) {
    return (
      <div className="owner-loading">
        <div className="owner-loader"></div>
        <p>Loading your dashboard...</p>
      </div>
    )
  }

  if (error) {
    return (
      <main className="dashboard-content owner-dashboard">
        <div className="owner-error">⚠️ {error}</div>
      </main>
    )
  }

  const statistics = [
    {
      title: 'Total Admins',
      value: summary?.totalAdmins ?? 0,
      icon: '👥',
      color: 'blue',
      description: 'Registered administrators'
    },
    {
      title: 'Active Admins',
      value: summary?.activeAdmins ?? 0,
      icon: '✅',
      color: 'green',
      description: 'Currently active accounts'
    },
    {
      title: 'Deactivated Admins',
      value: summary?.deactivatedAdmins ?? 0,
      icon: '🚫',
      color: 'orange',
      description: 'Inactive accounts'
    },
    {
      title: 'Total Roles',
      value: summary?.totalRoles ?? 0,
      icon: '🛡️',
      color: 'purple',
      description: 'Available admin roles'
    },
    {
      title: 'Total Audit Logs',
      value: summary?.totalAuditLogs ?? 0,
      icon: '📋',
      color: 'pink',
      description: 'Recorded system activities'
    }
  ]

  return (
    <main className="dashboard-content owner-dashboard">

      {/* Welcome Section */}
      <section className="owner-welcome">
        <div>
          <span className="owner-welcome-label">
            SMARTMALL ADMINISTRATION
          </span>

          <h1>
            Mall Owner Dashboard
          </h1>

          <p>
            Welcome back, {admin?.fullName || 'Mall Owner'}!
            Here's your SmartMall administration overview.
          </p>
        </div>

        <div className="owner-welcome-icon">
          🏙️
        </div>
      </section>

      {/* Statistics */}
      <section className="owner-stat-section">
        <div className="owner-section-heading">
          <div>
            <h2>Dashboard Overview</h2>
            <p>Monitor your mall administration at a glance.</p>
          </div>
        </div>

        <div className="owner-stat-grid">
          {statistics.map((item) => (
            <div
              className={`owner-stat-card owner-stat-${item.color}`}
              key={item.title}
            >
              <div className="owner-stat-top">
                <div className="owner-stat-icon">
                  {item.icon}
                </div>

                <span className="owner-stat-label">
                  {item.title}
                </span>
              </div>

              <h2>{item.value}</h2>

              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Activities */}
      <section className="owner-activities-section">
        <div className="owner-section-heading">
          <div>
            <h2>Recent Activities</h2>
            <p>Latest actions performed in SmartMall administration.</p>
          </div>

          <span className="owner-activity-count">
            {activities.length} Activities
          </span>
        </div>

        {activities.length === 0 ? (
          <div className="owner-empty">
            <span>📭</span>
            <h3>No recent activities</h3>
            <p>There are no recorded activities to display.</p>
          </div>
        ) : (
          <div className="owner-activity-list">
            {activities.map((activity, index) => (
              <div
                className="owner-activity-item"
                key={activity.id || index}
              >
                <div className="owner-activity-icon">
                  📌
                </div>

                <div className="owner-activity-details">
                  <strong>
                    {activity.adminName || 'Unknown Admin'}
                  </strong>

                  <p>
                    {activity.action} — {activity.entityType}
                  </p>

                  <small>
                    {activity.createdAt
                      ? new Date(activity.createdAt).toLocaleString()
                      : ''}
                  </small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </main>
  )
}

export default OwnerDashboard
