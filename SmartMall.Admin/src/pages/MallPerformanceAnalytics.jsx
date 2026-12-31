import { useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import '../styles/MallPerformanceAnalytics.css'

const getArray = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.$values)) return data.$values
  if (Array.isArray(data?.data?.$values)) return data.data.$values
  return []
}

const getField = (item, ...keys) => {
  for (const key of keys) {
    if (item?.[key] !== undefined && item?.[key] !== null) {
      return item[key]
    }
  }
  return null
}

const getId = (item) => getField(item, 'id', 'Id')

const getFloorId = (item) =>
  getField(item, 'floorId', 'FloorId')

const getMapNodeId = (item) =>
  getField(item, 'mapNodeId', 'MapNodeId')

const isNotDeleted = (item) =>
  getField(item, 'isDeleted', 'IsDeleted') !== true

const isActiveShop = (shop) => {
  if (!isNotDeleted(shop)) return false

  const active = getField(shop, 'isActive', 'IsActive')

  if (typeof active === 'boolean') return active

  const status = getField(shop, 'status', 'Status')

  if (typeof status === 'string') {
    return status.toLowerCase() === 'active'
  }

  // If the API does not provide an active status,
  // treat non-deleted shops as active.
  return true
}

const getCreatedDate = (item) => {
  const value = getField(
    item,
    'createdAt',
    'CreatedAt',
    'createdOn',
    'CreatedOn',
    'dateCreated',
    'DateCreated'
  )

  if (!value) return null

  const date = new Date(value)

  return Number.isNaN(date.getTime()) ? null : date
}

const getMonthLabel = (date) =>
  date.toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit'
  })

const getShortDate = (date) =>
  date.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short'
  })

function MallPerformanceAnalytics() {
  const [shops, setShops] = useState([])
  const [foodDining, setFoodDining] = useState([])
  const [entertainment, setEntertainment] = useState([])
  const [facilities, setFacilities] = useState([])
  const [floors, setFloors] = useState([])
  const [mapNodes, setMapNodes] = useState([])

  const [period, setPeriod] = useState('weekly')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)

  useEffect(() => {
    loadAnalytics()
  }, [])

  const loadAnalytics = async () => {
    setLoading(true)
    setError('')

    const endpoints = [
      { name: 'Shops', request: () => api.get('/shops') },
      { name: 'Food & Dining', request: () => api.get('/food-dining') },
      { name: 'Entertainment', request: () => api.get('/entertainment') },
      { name: 'Facilities', request: () => api.get('/facilities') },
      { name: 'Floors', request: () => api.get('/floors') },
      { name: 'Map Nodes', request: () => api.get('/map-nodes') }
    ]

    try {
      const results = await Promise.allSettled(
        endpoints.map((endpoint) => endpoint.request())
      )

      const failed = []

      const updateState = (result, setter, name) => {
        if (result.status === 'fulfilled') {
          setter(getArray(result.value.data))
        } else {
          setter([])
          failed.push(name)
        }
      }

      updateState(results[0], setShops, 'Shops')
      updateState(results[1], setFoodDining, 'Food & Dining')
      updateState(results[2], setEntertainment, 'Entertainment')
      updateState(results[3], setFacilities, 'Facilities')
      updateState(results[4], setFloors, 'Floors')
      updateState(results[5], setMapNodes, 'Map Nodes')

      if (failed.length > 0) {
        setError(
          `Some analytics data could not be loaded: ${failed.join(', ')}. Check API permissions and endpoints.`
        )
      }

      setLastUpdated(new Date())
    } catch {
      setError('Unable to load analytics data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const activeShops = useMemo(
    () => shops.filter(isActiveShop),
    [shops]
  )

  const totalBusinesses = useMemo(
    () =>
      shops.filter(isNotDeleted).length +
      foodDining.filter(isNotDeleted).length +
      entertainment.filter(isNotDeleted).length +
      facilities.filter(isNotDeleted).length,
    [shops, foodDining, entertainment, facilities]
  )

  const businessItems = useMemo(
    () => [
      ...shops.filter(isNotDeleted).map((item) => ({
        ...item,
        businessType: 'Shop'
      })),
      ...foodDining.filter(isNotDeleted).map((item) => ({
        ...item,
        businessType: 'Food & Dining'
      })),
      ...entertainment.filter(isNotDeleted).map((item) => ({
        ...item,
        businessType: 'Entertainment'
      })),
      ...facilities.filter(isNotDeleted).map((item) => ({
        ...item,
        businessType: 'Facility'
      }))
    ],
    [shops, foodDining, entertainment, facilities]
  )

  const floorDistribution = useMemo(() => {
    const floorMap = new Map()

    floors.forEach((floor) => {
      const floorId = getId(floor)

      floorMap.set(String(floorId), {
        id: floorId,
        name:
          getField(floor, 'name', 'Name', 'floorName', 'FloorName') ||
          `Floor ${floorId}`,
        shops: 0,
        foodDining: 0,
        entertainment: 0,
        facilities: 0
      })
    })

    businessItems.forEach((item) => {
      const floorId = getFloorId(item)

      if (floorId === null || floorId === undefined) return

      const key = String(floorId)

      if (!floorMap.has(key)) {
        floorMap.set(key, {
          id: floorId,
          name: `Floor ${floorId}`,
          shops: 0,
          foodDining: 0,
          entertainment: 0,
          facilities: 0
        })
      }

      const floor = floorMap.get(key)

      if (item.businessType === 'Shop') floor.shops += 1
      if (item.businessType === 'Food & Dining') floor.foodDining += 1
      if (item.businessType === 'Entertainment') floor.entertainment += 1
      if (item.businessType === 'Facility') floor.facilities += 1
    })

    return Array.from(floorMap.values()).sort(
      (a, b) => Number(a.id) - Number(b.id)
    )
  }, [floors, businessItems])

  const occupancy = useMemo(() => {
    const totalNodes = mapNodes.length

    const assignedNodeIds = new Set(
      businessItems
        .map(getMapNodeId)
        .filter((id) => id !== null && id !== undefined && id !== '')
        .map(String)
    )

    const occupied = Math.min(assignedNodeIds.size, totalNodes)
    const unassigned = Math.max(totalNodes - occupied, 0)

    return {
      total: totalNodes,
      occupied,
      unassigned,
      percentage:
        totalNodes > 0
          ? Math.round((occupied / totalNodes) * 100)
          : 0
    }
  }, [mapNodes, businessItems])

  const chartData = useMemo(() => {
    const now = new Date()
    const allDates = businessItems
      .map(getCreatedDate)
      .filter(Boolean)

    if (allDates.length === 0) {
      return {
        hasDates: false,
        items: []
      }
    }

    if (period === 'weekly') {
      const items = []

      for (let i = 6; i >= 0; i -= 1) {
        const date = new Date(now)
        date.setHours(0, 0, 0, 0)
        date.setDate(now.getDate() - i)

        const start = new Date(date)
        const end = new Date(date)
        end.setDate(end.getDate() + 1)

        const count = allDates.filter(
          (created) => created >= start && created < end
        ).length

        items.push({
          label: getShortDate(date),
          count
        })
      }

      return { hasDates: true, items }
    }

    const items = []

    for (let i = 5; i >= 0; i -= 1) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - i,
        1
      )

      const nextMonth = new Date(
        date.getFullYear(),
        date.getMonth() + 1,
        1
      )

      const count = allDates.filter(
        (created) => created >= date && created < nextMonth
      ).length

      items.push({
        label: getMonthLabel(date),
        count
      })
    }

    return { hasDates: true, items }
  }, [businessItems, period])

  const maxChartValue = Math.max(
    ...chartData.items.map((item) => item.count),
    1
  )

  if (loading) {
    return (
      <main className="mall-analytics-page">
        <div className="mall-analytics-loading">
          <div className="mall-analytics-spinner" />
          <p>Loading mall performance analytics...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="mall-analytics-page">
      <header className="mall-analytics-header">
        <div>
          <h1 className="dashboard-title">
            Mall Performance Analytics
          </h1>
          <p className="dashboard-subtitle">
            Overview of mall businesses, floor distribution and map occupancy.
          </p>
          {lastUpdated && (
            <span className="mall-analytics-updated">
              Last updated: {lastUpdated.toLocaleString()}
            </span>
          )}
        </div>

        <button
          type="button"
          className="mall-analytics-refresh"
          onClick={loadAnalytics}
        >
          ↻ Refresh Data
        </button>
      </header>

      {error && (
        <div className="mall-analytics-warning" role="alert">
          {error}
        </div>
      )}

      {/* Overview cards */}
      <section className="mall-analytics-summary">
        <article className="mall-analytics-stat-card">
          <div className="mall-analytics-stat-icon shops-icon">S</div>
          <div>
            <span>Total Shops</span>
            <strong>{shops.filter(isNotDeleted).length}</strong>
            <small>Registered shops</small>
          </div>
        </article>

        <article className="mall-analytics-stat-card">
          <div className="mall-analytics-stat-icon active-icon">A</div>
          <div>
            <span>Active Shops</span>
            <strong>{activeShops.length}</strong>
            <small>Currently active</small>
          </div>
        </article>

        <article className="mall-analytics-stat-card">
          <div className="mall-analytics-stat-icon food-icon">F</div>
          <div>
            <span>Food & Dining</span>
            <strong>{foodDining.filter(isNotDeleted).length}</strong>
            <small>Food outlets</small>
          </div>
        </article>

        <article className="mall-analytics-stat-card">
          <div className="mall-analytics-stat-icon entertainment-icon">E</div>
          <div>
            <span>Entertainment</span>
            <strong>{entertainment.filter(isNotDeleted).length}</strong>
            <small>Entertainment places</small>
          </div>
        </article>
      </section>

      {/* Additional business overview */}
      <section className="mall-analytics-overview-strip">
        <div>
          <span>Total Business Locations</span>
          <strong>{totalBusinesses}</strong>
        </div>
        <div>
          <span>Facilities</span>
          <strong>{facilities.filter(isNotDeleted).length}</strong>
        </div>
        <div>
          <span>Floors</span>
          <strong>{floors.length}</strong>
        </div>
        <div>
          <span>Map Nodes</span>
          <strong>{mapNodes.length}</strong>
        </div>
      </section>

      {/* Floor-wise distribution */}
      <section className="mall-analytics-section">
        <div className="mall-analytics-section-heading">
          <div>
            <h2>Floor-wise Business Distribution</h2>
            <p>Number of businesses registered on each floor.</p>
          </div>
        </div>

        {floorDistribution.length === 0 ? (
          <div className="mall-analytics-empty">
            No floor distribution data available.
          </div>
        ) : (
          <div className="mall-analytics-floor-list">
            {floorDistribution.map((floor) => {
              const total =
                floor.shops +
                floor.foodDining +
                floor.entertainment +
                floor.facilities

              const maxFloorTotal = Math.max(
                ...floorDistribution.map(
                  (item) =>
                    item.shops +
                    item.foodDining +
                    item.entertainment +
                    item.facilities
                ),
                1
              )

              return (
                <article
                  className="mall-analytics-floor-row"
                  key={floor.id}
                >
                  <div className="mall-analytics-floor-title">
                    <strong>{floor.name}</strong>
                    <span>{total} businesses</span>
                  </div>

                  <div className="mall-analytics-floor-bar">
                    {total > 0 && (
                      <>
                        <span
                          className="floor-bar-shops"
                          style={{
                            width: `${(floor.shops / maxFloorTotal) * 100}%`
                          }}
                        />
                        <span
                          className="floor-bar-food"
                          style={{
                            width: `${(floor.foodDining / maxFloorTotal) * 100}%`
                          }}
                        />
                        <span
                          className="floor-bar-entertainment"
                          style={{
                            width: `${(floor.entertainment / maxFloorTotal) * 100}%`
                          }}
                        />
                        <span
                          className="floor-bar-facilities"
                          style={{
                            width: `${(floor.facilities / maxFloorTotal) * 100}%`
                          }}
                        />
                      </>
                    )}
                  </div>

                  <div className="mall-analytics-floor-counts">
                    <span>Shops: {floor.shops}</span>
                    <span>Food: {floor.foodDining}</span>
                    <span>Entertainment: {floor.entertainment}</span>
                    <span>Facilities: {floor.facilities}</span>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <div className="mall-analytics-legend">
          <span><i className="legend-shops" /> Shops</span>
          <span><i className="legend-food" /> Food & Dining</span>
          <span><i className="legend-entertainment" /> Entertainment</span>
          <span><i className="legend-facilities" /> Facilities</span>
        </div>
      </section>

      {/* Weekly / Monthly chart */}
      <section className="mall-analytics-section">
        <div className="mall-analytics-section-heading">
          <div>
            <h2>Business Registration Trends</h2>
            <p>New business records created during the selected period.</p>
          </div>

          <div className="mall-analytics-period-switch">
            <button
              type="button"
              className={period === 'weekly' ? 'active' : ''}
              onClick={() => setPeriod('weekly')}
            >
              Weekly
            </button>
            <button
              type="button"
              className={period === 'monthly' ? 'active' : ''}
              onClick={() => setPeriod('monthly')}
            >
              Monthly
            </button>
          </div>
        </div>

        {!chartData.hasDates ? (
          <div className="mall-analytics-empty">
            <strong>Registration date information is unavailable.</strong>
            <p>
              The business APIs need to return a CreatedAt, CreatedOn
              or DateCreated field to display weekly and monthly trends.
            </p>
          </div>
        ) : (
          <div className="mall-analytics-chart">
            {chartData.items.map((item) => {
              const height =
                item.count === 0
                  ? 0
                  : Math.max((item.count / maxChartValue) * 100, 5)

              return (
                <div
                  className="mall-analytics-chart-column"
                  key={item.label}
                >
                  <strong>{item.count}</strong>
                  <div className="mall-analytics-chart-track">
                    <div
                      className="mall-analytics-chart-bar"
                      style={{ height: `${height}%` }}
                    />
                  </div>
                  <span>{item.label}</span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Mall occupancy */}
      <section className="mall-analytics-section">
        <div className="mall-analytics-section-heading">
          <div>
            <h2>Mall Map Occupancy Overview</h2>
            <p>
              Map nodes assigned to business locations compared with
              total available map nodes.
            </p>
          </div>
        </div>

        {occupancy.total === 0 ? (
          <div className="mall-analytics-empty">
            No map node data available to calculate occupancy.
          </div>
        ) : (
          <div className="mall-analytics-occupancy">
            <div className="mall-analytics-occupancy-chart">
              <div
                className="mall-analytics-occupancy-ring"
                style={{
                  '--occupancy-value': `${occupancy.percentage}%`
                }}
              >
                <div>
                  <strong>{occupancy.percentage}%</strong>
                  <span>Occupied</span>
                </div>
              </div>
            </div>

            <div className="mall-analytics-occupancy-details">
              <div>
                <span className="occupancy-dot occupied-dot" />
                <span>Occupied map nodes</span>
                <strong>{occupancy.occupied}</strong>
              </div>
              <div>
                <span className="occupancy-dot available-dot" />
                <span>Unassigned map nodes</span>
                <strong>{occupancy.unassigned}</strong>
              </div>
              <div className="occupancy-total-row">
                <span>Total map nodes</span>
                <strong>{occupancy.total}</strong>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}

export default MallPerformanceAnalytics