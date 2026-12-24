
import { useEffect, useMemo, useState } from 'react'
import {
    getParkingVehicles,
    getParkingSessions,
    manualCheckOut
} from '../../services/parkingService'
import './VehiclesSessionsManagement.css'

function VehiclesSessionsManagement() {

    // Main page states
    const [activeTab, setActiveTab] = useState('vehicles')
    const [vehicles, setVehicles] = useState([])
    const [sessions, setSessions] = useState([])

    // Loading and error states
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    // Search and filter states
    const [searchTerm, setSearchTerm] = useState('')
    const [sessionFilter, setSessionFilter] = useState('all')

    // Manual check-out states
    const [selectedSession, setSelectedSession] = useState(null)
    const [checkingOut, setCheckingOut] = useState(false)

    // Load vehicles and sessions from backend
    const loadData = async () => {
        try {
            setLoading(true)
            setError('')

            const [vehicleResponse, sessionResponse] =
                await Promise.all([
                    getParkingVehicles(),
                    getParkingSessions()
                ])

            setVehicles(vehicleResponse.data || [])
            setSessions(sessionResponse.data || [])

        } catch (err) {
            console.error('Error loading parking data:', err)

            setError(
                err.response?.data?.message ||
                'Failed to load vehicles and parking sessions.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadData()
    }, [])

    // Dashboard summary calculations
    const activeSessions = sessions.filter(
        session => session.isActive
    ).length

    const completedSessions = sessions.filter(
        session => !session.isActive
    ).length

    // Filter vehicles by number plate
    const filteredVehicles = useMemo(() => {
        return vehicles.filter(vehicle =>
            vehicle.licensePlate
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase()) ||
            vehicle.normalizedLicensePlate
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase())
        )
    }, [vehicles, searchTerm])

    // Filter parking sessions
    const filteredSessions = useMemo(() => {
        return sessions.filter(session => {

            const matchesSearch =
                session.licensePlate
                    ?.toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                session.slotNumber
                    ?.toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                session.zoneName
                    ?.toLowerCase()
                    .includes(searchTerm.toLowerCase())

            const matchesStatus =
                sessionFilter === 'all' ||
                (sessionFilter === 'active' && session.isActive) ||
                (sessionFilter === 'completed' && !session.isActive)

            return matchesSearch && matchesStatus
        })
    }, [sessions, searchTerm, sessionFilter])

    // Format date and time
    const formatDateTime = (date) => {
        if (!date) return 'Not available'

        return new Date(date).toLocaleString()
    }

    // Calculate readable parking duration
    const calculateDuration = (entryTime, exitTime) => {
        if (!entryTime) return 'Not available'

        const start = new Date(entryTime)
        const end = exitTime ? new Date(exitTime) : new Date()

        const totalMinutes = Math.max(
            0,
            Math.floor((end - start) / 60000)
        )

        const hours = Math.floor(totalMinutes / 60)
        const minutes = totalMinutes % 60

        return `${hours}h ${minutes}m`
    }

    // Handle manual check-out confirmation
    const handleManualCheckOut = async () => {
        if (!selectedSession) return

        try {
            setCheckingOut(true)
            setError('')
            setSuccess('')

            await manualCheckOut(selectedSession.id)

            setSuccess(
                `Session for ${selectedSession.licensePlate} checked out successfully.`
            )

            setSelectedSession(null)

            // Refresh vehicle and session data
            await loadData()

        } catch (err) {
            console.error('Manual check-out failed:', err)

            setError(
                err.response?.data?.message ||
                'Manual check-out failed. Please try again.'
            )
        } finally {
            setCheckingOut(false)
        }
    }

    if (loading) {
        return (
            <div className="vehicles-sessions-page">
                <div className="vs-loading">
                    Loading vehicles and parking sessions...
                </div>
            </div>
        )
    }

    return (
        <div className="vehicles-sessions-page">

            {/* Page Header */}
            <div className="vs-page-header">
                <div>
                    <h2>Vehicles & Sessions</h2>
                    <p>
                        Monitor registered vehicles and parking sessions.
                    </p>
                </div>

                <button
                    className="vs-refresh-btn"
                    onClick={loadData}
                    disabled={loading}
                >
                    ↻ Refresh
                </button>
            </div>

            {/* Summary Cards */}
            <div className="vs-summary-grid">

                <div className="vs-summary-card">
                    <div className="vs-summary-icon">🚗</div>
                    <div>
                        <h3>{vehicles.length}</h3>
                        <p>Total Vehicles</p>
                    </div>
                </div>

                <div className="vs-summary-card">
                    <div className="vs-summary-icon">🅿️</div>
                    <div>
                        <h3>{activeSessions}</h3>
                        <p>Active Sessions</p>
                    </div>
                </div>

                <div className="vs-summary-card">
                    <div className="vs-summary-icon">✓</div>
                    <div>
                        <h3>{completedSessions}</h3>
                        <p>Completed Sessions</p>
                    </div>
                </div>

            </div>

            {/* Success and Error Messages */}
            {success && (
                <div className="vs-success-message">
                    {success}
                </div>
            )}

            {error && (
                <div className="vs-error-message">
                    {error}
                </div>
            )}

            {/* Tabs */}
            <div className="vs-tabs">

                <button
                    className={activeTab === 'vehicles' ? 'active' : ''}
                    onClick={() => {
                        setActiveTab('vehicles')
                        setSearchTerm('')
                    }}
                >
                    Vehicles ({vehicles.length})
                </button>

                <button
                    className={activeTab === 'sessions' ? 'active' : ''}
                    onClick={() => {
                        setActiveTab('sessions')
                        setSearchTerm('')
                    }}
                >
                    Parking Sessions ({sessions.length})
                </button>

            </div>

            {/* Search and Filters */}
            <div className="vs-toolbar">

                <input
                    type="text"
                    placeholder={
                        activeTab === 'vehicles'
                            ? 'Search by number plate...'
                            : 'Search by plate, slot or zone...'
                    }
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />

                {activeTab === 'sessions' && (
                    <select
                        value={sessionFilter}
                        onChange={(e) =>
                            setSessionFilter(e.target.value)
                        }
                    >
                        <option value="all">All Sessions</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                    </select>
                )}

            </div>

            {/* Vehicles Table */}
            {activeTab === 'vehicles' && (
                <div className="vs-table-section">

                    <h3>Registered Vehicles</h3>

                    <div className="vs-table-wrapper">
                        <table className="vs-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>License Plate</th>
                                    <th>Normalized Plate</th>
                                    <th>Total Sessions</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredVehicles.length > 0 ? (
                                    filteredVehicles.map((vehicle, index) => (
                                        <tr key={vehicle.id}>
                                            <td>{index + 1}</td>

                                            <td>
                                                <strong>
                                                    {vehicle.licensePlate}
                                                </strong>
                                            </td>

                                            <td>
                                                {vehicle.normalizedLicensePlate}
                                            </td>

                                            <td>{vehicle.totalSessions}</td>

                                            <td>
                                                <span className={
                                                    vehicle.hasActiveSession
                                                        ? 'vs-status active'
                                                        : 'vs-status completed'
                                                }>
                                                    {vehicle.hasActiveSession
                                                        ? 'Currently Parked'
                                                        : 'Not Parked'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="vs-empty">
                                            No vehicles found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                </div>
            )}

            {/* Parking Sessions Table */}
            {activeTab === 'sessions' && (
                <div className="vs-table-section">

                    <h3>Parking Session History</h3>

                    <div className="vs-table-wrapper">
                        <table className="vs-table">
                            <thead>
                                <tr>
                                    <th>Vehicle</th>
                                    <th>Parking Slot</th>
                                    <th>Zone</th>
                                    <th>Entry Time</th>
                                    <th>Exit Time</th>
                                    <th>Duration</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredSessions.length > 0 ? (
                                    filteredSessions.map(session => (
                                        <tr key={session.id}>

                                            <td>
                                                <strong>
                                                    {session.licensePlate}
                                                </strong>
                                            </td>

                                            <td>
                                                {session.slotNumber || 'Not assigned'}
                                            </td>

                                            <td>
                                                {session.zoneName || 'Not assigned'}
                                            </td>

                                            <td>
                                                {formatDateTime(session.entryTime)}
                                            </td>

                                            <td>
                                                {formatDateTime(session.exitTime)}
                                            </td>

                                            <td>
                                                {calculateDuration(
                                                    session.entryTime,
                                                    session.exitTime
                                                )}
                                            </td>

                                            <td>
                                                <span className={
                                                    session.isActive
                                                        ? 'vs-status active'
                                                        : 'vs-status completed'
                                                }>
                                                    {session.isActive
                                                        ? 'Active'
                                                        : 'Completed'}
                                                </span>
                                            </td>

                                            <td>
                                                {session.isActive ? (
                                                    <button
                                                        className="vs-checkout-btn"
                                                        onClick={() =>
                                                            setSelectedSession(session)
                                                        }
                                                    >
                                                        Manual Check-out
                                                    </button>
                                                ) : (
                                                    <span className="vs-no-action">
                                                        —
                                                    </span>
                                                )}
                                            </td>

                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="8" className="vs-empty">
                                            No parking sessions found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                </div>
            )}

            {/* Manual Check-out Confirmation */}
            {selectedSession && (
                <div className="vs-modal-overlay">

                    <div className="vs-confirm-modal">

                        <h3>Confirm Manual Check-out</h3>

                        <p>
                            Are you sure you want to manually check out
                            this vehicle?
                        </p>

                        <div className="vs-confirm-details">
                            <p>
                                <strong>Vehicle:</strong>{' '}
                                {selectedSession.licensePlate}
                            </p>

                            <p>
                                <strong>Parking Slot:</strong>{' '}
                                {selectedSession.slotNumber || 'Not assigned'}
                            </p>

                            <p>
                                <strong>Entry Time:</strong>{' '}
                                {formatDateTime(selectedSession.entryTime)}
                            </p>
                        </div>

                        <p className="vs-warning-text">
                            Please confirm that the vehicle has already
                            left the parking area.
                        </p>

                        <div className="vs-modal-actions">

                            <button
                                className="vs-cancel-btn"
                                onClick={() => setSelectedSession(null)}
                                disabled={checkingOut}
                            >
                                Cancel
                            </button>

                            <button
                                className="vs-confirm-btn"
                                onClick={handleManualCheckOut}
                                disabled={checkingOut}
                            >
                                {checkingOut
                                    ? 'Processing...'
                                    : 'Confirm Check-out'}
                            </button>

                        </div>

                    </div>

                </div>
            )}

        </div>
    )
}

export default VehiclesSessionsManagement
