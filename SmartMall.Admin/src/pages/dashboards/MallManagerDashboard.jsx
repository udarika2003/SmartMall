import { useEffect, useState } from 'react'
import api from '../../services/api'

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

  return (
    <main className="dashboard-content mall-manager-dashboard">
      <h1 className="dashboard-title">
        Mall Manager Dashboard
      </h1>

      <p className="dashboard-subtitle">
        Welcome, {admin?.fullName || 'Mall Manager'}.
        Manage SmartMall's daily operations.
      </p>

      <div className="dashboard-stats">
        <div className="stat-card">
          <h3>Total Shops</h3>
          <h2>
            {loading ? 'Loading...' : stats.totalShops ?? 0}
          </h2>
        </div>

        <div className="stat-card">
          <h3>Dining Outlets</h3>
          <h2>
            {loading ? 'Loading...' : stats.diningOutlets ?? 0}
          </h2>
        </div>

        <div className="stat-card">
          <h3>Entertainment Facilities</h3>
          <h2>
            {loading ? 'Loading...' : stats.entertainmentFacilities ?? 0}
          </h2>
        </div>

        <div className="stat-card">
          <h3>Total Facilities</h3>
          <h2>
            {loading ? 'Loading...' : stats.totalFacilities ?? 0}
          </h2>
        </div>

        <div className="stat-card">
          <h3>Operational Issues</h3>
          <h2>--</h2>
        </div>
      </div>

      {error && (
        <p className="dashboard-subtitle" style={{ color: 'red' }}>
          {error}
        </p>
      )}

      <h2 className="activity-heading">
        Mall Operations
      </h2>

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
        <p className="dashboard-subtitle">
          No mall operation modules are assigned to your account.
        </p>
      )}
    </main>
  )
}

export default MallManagerDashboard
