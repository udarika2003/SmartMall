
function MallModulePage({ title, description, icon }) {
  return (
    <main className="dashboard-content">
      <div className="admin-page-header">
        <div>
          <h1 className="dashboard-title">
            {icon} {title}
          </h1>

          <p className="dashboard-subtitle">
            {description}
          </p>
        </div>
      </div>

      <div className="shop-card">
        <div className="shop-card-content">
          <h3>{title}</h3>

          <p>
            This management module is ready for its management
            functionality.
          </p>
        </div>
      </div>
    </main>
  )
}

export default MallModulePage
