

import { useEffect, useState } from 'react'
import api from '../../services/api'
import '../../styles/OwnerDashboard.css'

function MallManagerDashboard({ admin, onNavigate }) {
  const permissions = admin?.permissions || []

  const hasPermission = (permission) =>
    permission ? permissions.includes(permission) : false

  const [stats, setStats] = useState({
    totalShops: 0,
    diningOutlets: 0,
    entertainmentFacilities: 0,
    totalFacilities: 0,
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchDashboardStats = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await api.get(
          '/dashboard/mall-manager/summary'
        )

        if (isMounted) {
          setStats(response.data)
        }
      } catch (err) {
        console.error('Dashboard statistics error:', err)

        if (isMounted) {
          setError(
            err.response?.data?.message ||
            'Unable to load dashboard statistics.'
          )
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchDashboardStats()

    return () => {
      isMounted = false
    }
  }, [])

  const modules = [
    {
      title: 'Shops Management',
      page: 'Shops Management',
      description: 'Manage mall shops and store information.',
      viewPermission: 'shops.view',
      managePermission: 'shops.manage',
      icon: '🏬',
      style: 'shops',
    },
    {
      title: 'Food & Dining',
      page: 'Food & Dining',
      description: 'Manage restaurants and food outlets.',
      viewPermission: 'dining.view',
      managePermission: 'dining.manage',
      icon: '🍽️',
      style: 'dining',
    },
    {
      title: 'Entertainment',
      page: 'Entertainment',
      description: 'Manage entertainment facilities and activities.',
      viewPermission: 'entertainment.view',
      managePermission: 'entertainment.manage',
      icon: '🎮',
      style: 'entertainment',
    },
    {
      title: 'Categories',
      page: 'Categories',
      description: 'View and manage mall shop categories.',
      viewPermission: 'categories.view',
      managePermission: 'categories.manage',
      icon: '📂',
      style: 'categories',
    },
    {
      title: 'Facilities',
      page: 'Facilities',
      description: 'Oversee mall facilities and daily operations.',
      viewPermission: 'facilities.view',
      managePermission: 'facilities.manage',
      icon: '🏢',
      style: 'facilities',
    },
    {
      title: 'Audit Logs',
      page: 'Audit Logs',
      description: 'Review administrator activities and system changes.',
      viewPermission: 'audit.view',
      managePermission: null,
      icon: '📋',
      style: 'audit',
    },
  ]

  const visibleModules = modules.filter((module) =>
    hasPermission(module.viewPermission)
  )

  const statistics = [
    {
      title: 'Total Shops',
      value: stats.totalShops,
      icon: '🏬',
      color: 'blue',
      description: 'Registered mall shops',
    },
    {
      title: 'Dining Outlets',
      value: stats.diningOutlets,
      icon: '🍽️',
      color: 'green',
      description: 'Food and dining outlets',
    },
    {
      title: 'Entertainment Facilities',
      value: stats.entertainmentFacilities,
      icon: '🎮',
      color: 'orange',
      description: 'Entertainment locations',
    },
    {
      title: 'Total Facilities',
      value: stats.totalFacilities,
      icon: '🏢',
      color: 'purple',
      description: 'Available mall facilities',
    },
  ]

  return (
    <main className="dashboard-content owner-dashboard">

      {/* Welcome Banner */}
      <section className="owner-welcome">
        <div>
          <span className="owner-welcome-label">
            SMARTMALL OPERATIONS
          </span>

          <h1>Mall Manager Dashboard</h1>

          <p>
            Welcome, {admin?.fullName || 'Mall Manager'}!
            Manage SmartMall's daily operations.
          </p>
        </div>

        <div className="owner-welcome-icon">
          🏙️
        </div>
      </section>

      {/* Dashboard Overview */}
      <section className="owner-stat-section">

        <div className="owner-section-heading">
          <div>
            <h2>Dashboard Overview</h2>
            <p>
              Monitor your mall operations at a glance.
            </p>
          </div>
        </div>

        {error && (
          <div className="owner-error">
            ⚠️ {error}
          </div>
        )}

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

              <h2>
                {loading ? '...' : item.value ?? 0}
              </h2>

              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Mall Operations */}
      <section className="owner-activities-section">

        <div className="owner-section-heading">
          <div>
            <h2>Mall Operations</h2>
            <p>
              Access and manage your assigned mall modules.
            </p>
          </div>

          <span className="owner-activity-count">
            {visibleModules.length} Modules
          </span>
        </div>

        {visibleModules.length > 0 ? (
          <div className="shops-grid">

            {visibleModules.map((module) => {
              const canManage = hasPermission(
                module.managePermission
              )

              return (
                <button
                  type="button"
                  className={`mall-module-card mall-module-${module.style}`}
                  key={module.title}
                  onClick={() => onNavigate?.(module.page)}
                >
                  <span className="mall-module-icon">
                    {module.icon}
                  </span>

                  <span className="mall-module-title">
                    {module.title}
                  </span>

                  <span className="mall-module-description">
                    {module.description}
                  </span>

                  <span className="mall-module-access">
                    {canManage ? 'View & Manage' : 'View Only'}
                  </span>

                  <span className="mall-module-arrow">
                    Open Module →
                  </span>
                </button>
              )
            })}

          </div>
        ) : (
          <div className="owner-empty">
            <span>📂</span>
            <h3>No modules available</h3>
            <p>
              No mall operation modules are assigned to your account.
            </p>
          </div>
        )}

      </section>

    </main>
  )
}

export default MallManagerDashboard
