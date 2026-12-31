
import { useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import '../styles/MallInformation.css'

const getArray = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.$values)) return data.$values
  return []
}

const getValue = (item, lower, upper, fallback = 'N/A') => {
  const value = item?.[lower] ?? item?.[upper]
  return value === null || value === undefined || value === ''
    ? fallback
    : value
}

const formatTime = (value) => {
  if (!value) return 'N/A'

  const time = String(value).trim().toUpperCase()
  const match24 = time.match(/^(\d{1,2})[.:](\d{2})(?::\d{2})?$/)

  if (match24) {
    const hours = Number(match24[1])
    const minutes = Number(match24[2])

    if (hours > 23 || minutes > 59) return time

    const period = hours >= 12 ? 'PM' : 'AM'
    const displayHour = hours % 12 || 12

    return `${String(displayHour).padStart(2, '0')}.${minutes} ${period}`
  }

  const match12 = time.match(/^(\d{1,2})[.:](\d{2})\s*(AM|PM)$/)

  if (match12) {
    return `${String(Number(match12[1])).padStart(2, '0')}.${match12[2]} ${match12[3]}`
  }

  return time
}

function MallInformation() {
  const [activeTab, setActiveTab] = useState('shops')

  const [shops, setShops] = useState([])
  const [foodDining, setFoodDining] = useState([])
  const [entertainment, setEntertainment] = useState([])
  const [categories, setCategories] = useState([])
  const [mapNodes, setMapNodes] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadMallInformation = async () => {
      setLoading(true)
      setError('')

      try {
        const results = await Promise.allSettled([
          api.get('/shops'),
          api.get('/food-dining'),
          api.get('/entertainment'),
          api.get('/categories'),
          api.get('/map-nodes')
        ])

        const [
          shopsResult,
          foodResult,
          entertainmentResult,
          categoriesResult,
          mapNodesResult
        ] = results

        const failedModules = []

        if (shopsResult.status === 'fulfilled') {
          setShops(getArray(shopsResult.value.data))
        } else {
          failedModules.push('Shops')
        }

        if (foodResult.status === 'fulfilled') {
          setFoodDining(getArray(foodResult.value.data))
        } else {
          failedModules.push('Food & Dining')
        }

        if (entertainmentResult.status === 'fulfilled') {
          setEntertainment(getArray(entertainmentResult.value.data))
        } else {
          failedModules.push('Entertainment')
        }

        if (categoriesResult.status === 'fulfilled') {
          setCategories(getArray(categoriesResult.value.data))
        }

        if (mapNodesResult.status === 'fulfilled') {
          setMapNodes(getArray(mapNodesResult.value.data))
        }

        if (failedModules.length > 0) {
          setError(
            `Unable to load: ${failedModules.join(', ')}. Please check your access permissions or try again.`
          )
        }
      } catch {
        setError('Unable to load mall information. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    loadMallInformation()
  }, [])

  const getCategoryName = (categoryId) => {
    if (categoryId === null || categoryId === undefined || categoryId === '') {
      return 'N/A'
    }

    const category = categories.find(
      (item) => Number(item.id ?? item.Id) === Number(categoryId)
    )

    return category
      ? getValue(category, 'name', 'Name')
      : `Category ID: ${categoryId}`
  }

  const getMapNodeName = (mapNodeId) => {
    if (!mapNodeId) return 'Not assigned'

    const node = mapNodes.find(
      (item) => Number(item.id ?? item.Id) === Number(mapNodeId)
    )

    return node
      ? `${getValue(node, 'name', 'Name')} (ID: ${mapNodeId})`
      : `Map Node ID: ${mapNodeId}`
  }

  const currentItems = useMemo(() => {
    if (activeTab === 'shops') return shops
    if (activeTab === 'food') return foodDining
    return entertainment
  }, [activeTab, shops, foodDining, entertainment])

  const pageTitle = {
    shops: 'Shops',
    food: 'Food & Dining',
    entertainment: 'Entertainment'
  }[activeTab]

  const getItemDetails = (item) => {
    const details = [
      {
        label: 'Unit Number',
        value: getValue(item, 'unitNumber', 'UnitNumber')
      },
      {
        label: 'Floor ID',
        value: getValue(item, 'floorId', 'FloorId')
      },
      {
        label: 'Category',
        value: getCategoryName(item.categoryId ?? item.CategoryId)
      },
      {
        label: 'Map Node',
        value: getMapNodeName(item.mapNodeId ?? item.MapNodeId)
      },
      {
        label: 'Opening Time',
        value: formatTime(item.openTime ?? item.OpenTime)
      },
      {
        label: 'Closing Time',
        value: formatTime(item.closeTime ?? item.CloseTime)
      },
      {
        label: 'Hotline',
        value: getValue(
          item,
          'hotlineNumber',
          'HotlineNumber',
          getValue(item, 'hotline', 'Hotline')
        )
      }
    ]

    return details
  }

  return (
    <main className="mall-information-page">
      <div className="mall-information-header">
        <div>
          <h1 className="dashboard-title">Mall Information</h1>
          <p className="dashboard-subtitle">
            View information about shops, food and dining, and entertainment
            facilities in the mall.
          </p>
        </div>
      </div>

      <div className="mall-information-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'shops'}
          className={activeTab === 'shops' ? 'active' : ''}
          onClick={() => setActiveTab('shops')}
        >
          Shops
          <span>{shops.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'food'}
          className={activeTab === 'food' ? 'active' : ''}
          onClick={() => setActiveTab('food')}
        >
          Food & Dining
          <span>{foodDining.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'entertainment'}
          className={activeTab === 'entertainment' ? 'active' : ''}
          onClick={() => setActiveTab('entertainment')}
        >
          Entertainment
          <span>{entertainment.length}</span>
        </button>
      </div>

      <div className="mall-information-list-heading">
        <h2>{pageTitle}</h2>
        <span>
          {currentItems.length} {activeTab === 'shops'
            ? 'shops'
            : activeTab === 'food'
              ? 'food and dining places'
              : 'entertainment facilities'}
        </span>
      </div>

      {loading ? (
        <div className="mall-information-message">
          Loading mall information...
        </div>
      ) : (
        <>
          {error && (
            <div className="mall-information-error" role="alert">
              {error}
            </div>
          )}

          {currentItems.length === 0 ? (
            <div className="mall-information-empty">
              No {pageTitle} records found.
            </div>
          ) : (
            <div className="mall-information-grid">
              {currentItems.map((item) => {
                const itemId = item.id ?? item.Id
                const itemName = getValue(item, 'name', 'Name', 'Unnamed')
                const imageUrl = item.imageUrl ?? item.ImageUrl
                const description = getValue(
                  item,
                  'description',
                  'Description',
                  'No description available.'
                )

                return (
                  <article
                    className="mall-information-card"
                    key={`${activeTab}-${itemId}`}
                  >
                    {imageUrl ? (
                      <div className="mall-information-image-wrapper">
                        <img
                          className="mall-information-image"
                          src={imageUrl}
                          alt={itemName}
                          onError={(event) => {
                            event.currentTarget.style.display = 'none'
                          }}
                        />
                      </div>
                    ) : (
                      <div className="mall-information-no-image">
                        <span>No Image Available</span>
                      </div>
                    )}

                    <div className="mall-information-card-content">
                      <div className="mall-information-card-heading">
                        <h3>{itemName}</h3>
                        <span className="mall-information-type">
                          {pageTitle}
                        </span>
                      </div>

                      <p className="mall-information-description">
                        {description}
                      </p>

                      <div className="mall-information-details">
                        {getItemDetails(item).map((detail) => (
                          <div
                            className="mall-information-detail"
                            key={detail.label}
                          >
                            <span>{detail.label}</span>
                            <strong>{detail.value}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}
    </main>
  )
}

export default MallInformation
