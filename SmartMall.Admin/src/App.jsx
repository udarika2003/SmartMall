

import { useState } from 'react'
import api from './services/api'

import OwnerDashboard from './pages/dashboards/OwnerDashboard'
import ParkingDashboard from './pages/dashboards/ParkingDashboard'
import SecurityDashboard from './pages/dashboards/SecurityDashboard'
import MarketingDashboard from './pages/dashboards/MarketingDashboard'
import TechnicalDashboard from './pages/dashboards/TechnicalDashboard'
import MallManagerDashboard from './pages/dashboards/MallManagerDashboard'

import AdminManagement from './pages/AdminManagement'
import ShopsManagement from './pages/ShopsManagement'
import FoodDiningManagement from './pages/FoodDiningManagement'
import EntertainmentManagement from './pages/EntertainmentManagement'
import FacilitiesManagement from './pages/FacilitiesManagement'
import CategoryManagement from './pages/CategoryManagement'
import PromotionsManagement from './pages/PromotionsManagement'
import AuditLogs from './pages/AuditLogs'
import MallInformation from './pages/MallInformation'
import MallPerformanceAnalytics from './pages/MallPerformanceAnalytics'

import './App.css'

const dashboardPriority = [
  'mallowner',
  'mallmanager',
  'parkingmanager',
  'securityofficer',
  'marketingmanager',
  'technicalofficer'
]

function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [admin, setAdmin] = useState(() => {
    const savedAdmin = sessionStorage.getItem('adminUser')
    const token = sessionStorage.getItem('accessToken')

    if (!savedAdmin || !token) return null

    try {
      return JSON.parse(savedAdmin)
    } catch {
      sessionStorage.removeItem('adminUser')
      sessionStorage.removeItem('accessToken')
      return null
    }
  })

  const handleLogin = async (e) => {
    e.preventDefault()

    setLoading(true)
    setError('')

    try {
      const response = await api.post('/auth/login', {
        email,
        password
      })

      const data = response.data

      const adminData = {
        email: data.email,
        fullName: data.fullName,
        roles: data.roles || [],
        permissions: data.permissions || []
      }

      sessionStorage.setItem('accessToken', data.accessToken)
      sessionStorage.setItem('adminUser', JSON.stringify(adminData))

      setAdmin(adminData)
      setActivePage('Dashboard')
      setPassword('')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to connect to the Admin API.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    sessionStorage.removeItem('accessToken')
    sessionStorage.removeItem('adminUser')

    setAdmin(null)
    setEmail('')
    setPassword('')
    setError('')
    setShowPassword(false)
    setActivePage('Dashboard')
  }

  // Role checking
  const hasRole = (role) => {
    return (admin?.roles || []).some(
      userRole =>
        String(userRole).trim().toLowerCase() ===
        role.toLowerCase()
    )
  }

  // Permission checking
  const hasPermission = (permission) => {
    return admin?.permissions?.includes(permission) ?? false
  }

  // Main roles
  const isMallOwner = hasRole('mallowner')
  const isMallManager = hasRole('mallmanager') && !isMallOwner

  // Owner permissions
  const canViewAdminManagement =
    isMallOwner && hasPermission('admins.view')

  const canViewOwnerAudit =
    isMallOwner && hasPermission('audit.view')

  // Mall Manager permissions
  const canViewShops =
    isMallManager && hasPermission('shops.view')

  const canViewDining =
    isMallManager && hasPermission('dining.view')

  const canViewEntertainment =
    isMallManager && hasPermission('entertainment.view')

  const canViewPromotions =
    isMallManager && hasPermission('promotions.view')

  const canViewCategories =
    isMallManager && hasPermission('categories.view')

  const canViewFacilities =
    isMallManager && hasPermission('facilities.view')

  const canViewManagerAudit =
    isMallManager && hasPermission('audit.view')

  // Owner Mall Information access
  const canViewMallInformation = isMallOwner
  const canViewMallAnalytics = isMallOwner

  const getDashboard = () => {
    const userRoles = (admin?.roles || []).map(role =>
      String(role).trim().toLowerCase()
    )

    const selectedRole = dashboardPriority.find(role =>
      userRoles.includes(role)
    )

    switch (selectedRole) {
      case 'mallowner':
        return (
          <OwnerDashboard
            admin={admin}
            onNavigate={setActivePage}
          />
        )

      case 'mallmanager':
        return (
          <MallManagerDashboard
            admin={admin}
            onNavigate={setActivePage}
          />
        )

      case 'parkingmanager':
        return <ParkingDashboard admin={admin} />

      case 'securityofficer':
        return <SecurityDashboard admin={admin} />

      case 'marketingmanager':
        return <MarketingDashboard admin={admin} />

      case 'technicalofficer':
        return <TechnicalDashboard admin={admin} />

      default:
        return (
          <main className="dashboard-content">
            <h1 className="dashboard-title">Dashboard Access</h1>
            <p className="dashboard-subtitle">
              Your account does not have an assigned dashboard role.
              Please contact the Mall Owner.
            </p>
          </main>
        )
    }
  }

  // Logged-in admin application
  if (admin) {
    return (
      <div className="app-layout">

        <header className="dashboard-header">
          <div className="header-brand">
            <div className="brand-icon">S</div>
            <h2>SmartMall Admin</h2>
          </div>

          <div className="header-user">
            <div className="user-info">
              <strong>{admin.fullName}</strong>
              <span>{admin.roles?.join(', ')}</span>
            </div>

            <button
              className="logout-button"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <div className="dashboard-navigation">

          <button
            onClick={() => setActivePage('Dashboard')}
            className={activePage === 'Dashboard' ? 'active' : ''}
          >
            Dashboard
          </button>

          {canViewAdminManagement && (
            <button
              onClick={() => setActivePage('Admin Management')}
              className={
                activePage === 'Admin Management' ? 'active' : ''
              }
            >
              Admin Management
            </button>
          )}

          {canViewMallInformation && (
            <button
              onClick={() => setActivePage('Mall Information')}
              className={
                activePage === 'Mall Information' ? 'active' : ''
              }
            >
              Mall Information
            </button>
          )}

          {canViewMallAnalytics && (
            <button
              onClick={() => setActivePage('Mall Performance Analytics')}
              className={
                activePage === 'Mall Performance Analytics' ? 'active' : ''
              }
            >
              Mall Performance Analytics
            </button>
          )}

          {canViewShops && (
            <button
              onClick={() => setActivePage('Shops Management')}
              className={
                activePage === 'Shops Management' ? 'active' : ''
              }
            >
              Shops Management
            </button>
          )}

          {canViewDining && (
            <button
              onClick={() => setActivePage('Food & Dining')}
              className={activePage === 'Food & Dining' ? 'active' : ''}
            >
              Food & Dining
            </button>
          )}

          {canViewEntertainment && (
            <button
              onClick={() => setActivePage('Entertainment')}
              className={activePage === 'Entertainment' ? 'active' : ''}
            >
              Entertainment
            </button>
          )}

          {canViewPromotions && (
            <button
              onClick={() => setActivePage('Promotions')}
              className={activePage === 'Promotions' ? 'active' : ''}
            >
              Promotions
            </button>
          )}

          {canViewCategories && (
            <button
              onClick={() => setActivePage('Categories')}
              className={activePage === 'Categories' ? 'active' : ''}
            >
              Categories
            </button>
          )}

          {canViewFacilities && (
            <button
              onClick={() => setActivePage('Facilities')}
              className={activePage === 'Facilities' ? 'active' : ''}
            >
              Facilities
            </button>
          )}

          {(canViewOwnerAudit || canViewManagerAudit) && (
            <button
              onClick={() =>
                setActivePage(
                  isMallOwner ? 'Owner Audit Logs' : 'Audit Logs'
                )
              }
              className={
                activePage === 'Owner Audit Logs' ||
                activePage === 'Audit Logs'
                  ? 'active'
                  : ''
              }
            >
              Audit Logs
            </button>
          )}

        </div>

        {activePage === 'Dashboard' && getDashboard()}

        {activePage === 'Admin Management' &&
          canViewAdminManagement && <AdminManagement />}

        {activePage === 'Mall Information' &&
          canViewMallInformation && <MallInformation />}

        {activePage === 'Mall Performance Analytics' &&
          canViewMallAnalytics && <MallPerformanceAnalytics />}

        {activePage === 'Owner Audit Logs' &&
          canViewOwnerAudit && <AuditLogs ownerView={true} />}

        {activePage === 'Shops Management' &&
          canViewShops && <ShopsManagement />}

        {activePage === 'Food & Dining' &&
          canViewDining && <FoodDiningManagement />}

        {activePage === 'Entertainment' &&
          canViewEntertainment && <EntertainmentManagement />}

        {activePage === 'Promotions' &&
          canViewPromotions && (
            <PromotionsManagement
              canManage={hasPermission('promotions.manage')}
            />
          )}

        {activePage === 'Categories' &&
          canViewCategories && <CategoryManagement />}

        {activePage === 'Facilities' &&
          canViewFacilities && <FacilitiesManagement />}

        {activePage === 'Audit Logs' &&
          canViewManagerAudit && <AuditLogs />}

      </div>
    )
  }

  // Premium SmartMall Login Page
  return (
    <main className="login-shell">

      {/* Left branding panel */}
      <section className="login-showcase">

        <div className="showcase-top">
          <div className="showcase-logo">S</div>
          <span>SmartMall</span>
        </div>

        <div className="showcase-content">
          <span className="showcase-tag">
            <span className="tag-dot"></span>
            SMART MALL MANAGEMENT
          </span>

          <h1>
            Manage your mall.
            <br />
            <span>Smarter than ever.</span>
          </h1>

          <p className="showcase-description">
            One intelligent platform to manage mall operations,
            discover insights and create better experiences.
          </p>

          {/* Decorative mall illustration */}
          <div className="mall-illustration" aria-hidden="true">
            <div className="illustration-sun"></div>
            <div className="illustration-cloud cloud-one"></div>
            <div className="illustration-cloud cloud-two"></div>

            <div className="mall-building">
              <div className="mall-roof"></div>
              <div className="mall-sign">
                <span className="mall-sign-mark">S</span>
                SMARTMALL
              </div>

              <div className="mall-windows">
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
              </div>

              <div className="mall-entrance">
                <span></span>
                <span></span>
              </div>
            </div>

            <div className="illustration-ground"></div>
            <div className="illustration-plant plant-left">✦</div>
            <div className="illustration-plant plant-right">✦</div>
          </div>

          <div className="showcase-features">
            <div className="showcase-feature">
              <span className="feature-check">✓</span>
              <span>Centralized mall operations</span>
            </div>

            <div className="showcase-feature">
              <span className="feature-check">✓</span>
              <span>Real-time management insights</span>
            </div>

            <div className="showcase-feature">
              <span className="feature-check">✓</span>
              <span>Secure role-based access</span>
            </div>
          </div>
        </div>

        <div className="showcase-footer">
          <span>© {new Date().getFullYear()} SmartMall</span>
          <span>Intelligent Mall Management Platform</span>
        </div>
      </section>

      {/* Right login panel */}
      <section className="login-form-panel">

        <div className="login-form-wrapper">

          <div className="login-mobile-brand">
            <div className="login-mobile-logo">S</div>
            <span>SmartMall</span>
          </div>

          <div className="login-welcome-icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9v11h14V9" />
              <path d="M9 20v-6h6v6" />
              <path d="M8 10h.01M16 10h.01" />
            </svg>
          </div>

          <div className="login-heading">
            <span className="login-eyebrow">ADMINISTRATOR ACCESS</span>
            <h2>Welcome back!</h2>
            <p>
              Sign in to access your SmartMall administration portal.
            </p>
          </div>

          <form className="premium-login-form" onSubmit={handleLogin}>

            <div className="login-field">
              <label htmlFor="email">Email Address</label>

              <div className="login-input-wrapper">
                <svg
                  className="input-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>

                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="password">Password</label>

              <div className="login-input-wrapper">
                <svg
                  className="input-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="4" y="10" width="16" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  <path d="M12 14v3" />
                </svg>

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 3l18 18" />
                      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                      <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 9 7 9 7a16 16 0 0 1-3.1 3.7" />
                      <path d="M6.2 6.2C4.1 7.5 3 12 3 12s4 7 9 7a9.8 9.8 0 0 0 3.2-.5" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="premium-login-error" role="alert">
                <span className="error-symbol">!</span>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="premium-signin-button"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="login-spinner"></span>
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <span className="signin-arrow">→</span>
                </>
              )}
            </button>

          </form>

          <div className="login-security-note">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="4" y="10" width="16" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
            <span>Your account is protected with secure access.</span>
          </div>

          <p className="login-bottom-text">
            SmartMall Admin Management System
          </p>

        </div>
      </section>

    </main>
  )
}

export default App
