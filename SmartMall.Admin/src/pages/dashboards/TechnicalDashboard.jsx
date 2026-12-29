
import { useState } from 'react'

import SystemMonitoring from '../../components/technical/SystemMonitoring'
import MapManagement from '../../components/technical/MapManagement'
import TechnicalReports from '../../components/technical/TechnicalReports'

const technicalSections = [
  'System Monitoring',
  'Map Management',
  'Technical Reports'
]

function TechnicalDashboard({ admin }) {
  const [activeSection, setActiveSection] = useState('Overview')

  // Display the selected technical component
  const renderSection = () => {
    if (activeSection === 'Overview') {
      return renderOverview()
    }

    if (activeSection === 'System Monitoring') {
      return <SystemMonitoring />
    }

    if (activeSection === 'Map Management') {
      return <MapManagement />
    }

    if (activeSection === 'Technical Reports') {
      return <TechnicalReports />
    }

    return null
  }

  // Main Technical Officer dashboard
  const renderOverview = () => (
    <>
      <h1 className="dashboard-title">
        Technical Operations
      </h1>

      <p className="dashboard-subtitle">
        Welcome, {admin?.fullName || 'Technical Officer'}.
        Monitor SmartMall technical systems and infrastructure.
      </p>

      {/* Dashboard Summary */}
      <div className="dashboard-stats">

        <div className="stat-card">
          <h3>System Status</h3>
          <h2>--</h2>
        </div>

        <div className="stat-card">
          <h3>Active Services</h3>
          <h2>--</h2>
        </div>

        <div className="stat-card">
          <h3>System Alerts</h3>
          <h2>--</h2>
        </div>

        <div className="stat-card">
          <h3>Pending Issues</h3>
          <h2>--</h2>
        </div>

      </div>

      <h2 className="activity-heading">
        Technical Management
      </h2>

      {/* Technical Feature Cards */}
      <div className="shops-grid">

        {technicalSections.map((section) => (
          <div
            key={section}
            className="shop-card technical-feature-card"
            role="button"
            tabIndex={0}
            onClick={() => setActiveSection(section)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setActiveSection(section)
              }
            }}
          >
            <div className="shop-card-content">

              <h3>{section}</h3>

              <p>
                {section === 'System Monitoring' &&
                  'Monitor application and infrastructure health.'}

                {section === 'Map Management' &&
                  'Manage mall maps and navigation information.'}

                {section === 'Technical Reports' &&
                  'Review system activity and technical issues.'}
              </p>

            </div>
          </div>
        ))}

      </div>
    </>
  )

  return (
    <main className="dashboard-content technical-dashboard">

      {/* Show Back button when a feature is selected */}
      {activeSection !== 'Overview' && (
        <button
          type="button"
          className="technical-back-button"
          onClick={() => setActiveSection('Overview')}
        >
          ← Back to Dashboard
        </button>
      )}

      {renderSection()}

    </main>
  )
}

export default TechnicalDashboard
