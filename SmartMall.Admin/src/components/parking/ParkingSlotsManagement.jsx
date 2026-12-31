
import { useEffect, useState } from 'react'

import {
    getParkingSlots,
    getParkingZones,
    createParkingSlot,
    updateParkingSlot
} from '../../services/parkingService'



import './ParkingSlotsManagement.css'

function ParkingSlotsManagement() {

    // Store parking slots and zones
    const [parkingSlots, setParkingSlots] = useState([])
    const [parkingZones, setParkingZones] = useState([])

    // Loading and saving states
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    // Error and success messages
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    // Form visibility
    const [showForm, setShowForm] = useState(false)

    // Editing slot ID
    const [editingId, setEditingId] = useState(null)

    // Initial form data
    const initialForm = {
        slotNumber: '',
        parkingZoneId: ''
    }

    const [formData, setFormData] = useState(initialForm)

    // =================================
    // LOAD PARKING SLOTS AND ZONES
    // =================================

    const fetchParkingData = async () => {
        try {
            setLoading(true)
            setError('')

            const [slotsResponse, zonesResponse] =
                await Promise.all([
                    getParkingSlots(),
                    getParkingZones()
                ])

            setParkingSlots(slotsResponse.data)
            setParkingZones(zonesResponse.data)

        } catch (err) {
            console.error('Parking slot loading error:', err)

            setError(
                err.response?.data?.message ||
                'Unable to load parking slot information.'
            )

        } finally {
            setLoading(false)
        }
    }

    // Load data when component starts
    useEffect(() => {
        fetchParkingData()
    }, [])

    // =================================
    // HANDLE FORM INPUT CHANGES
    // =================================

    const handleInputChange = (e) => {
        const { name, value } = e.target

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }))
    }

    // =================================
    // OPEN ADD SLOT FORM
    // =================================

    const handleAddSlot = () => {
        setEditingId(null)
        setFormData(initialForm)

        setError('')
        setSuccess('')

        setShowForm(true)
    }

    // =================================
    // OPEN EDIT SLOT FORM
    // =================================

    const handleEditSlot = (slot) => {
        setEditingId(slot.id)

        setFormData({
            slotNumber: slot.slotNumber,
            parkingZoneId: String(slot.parkingZoneId)
        })

        setError('')
        setSuccess('')

        setShowForm(true)
    }

    // =================================
    // SUBMIT ADD OR UPDATE REQUEST
    // =================================

    const handleSubmit = async (e) => {
        e.preventDefault()

        try {
            setSaving(true)
            setError('')
            setSuccess('')

            const payload = {
                slotNumber: formData.slotNumber.trim(),
                parkingZoneId: Number(formData.parkingZoneId)
            }

            // Validate form
            if (!payload.slotNumber || !payload.parkingZoneId) {
                setError('Please enter a slot number and select a parking zone.')
                return
            }

            // Update existing slot
            if (editingId !== null) {

                await updateParkingSlot(editingId, payload)

                setSuccess('Parking slot updated successfully.')

            } else {

                // Create new slot
                await createParkingSlot(payload)

                setSuccess('Parking slot created successfully.')
            }

            setShowForm(false)
            setEditingId(null)
            setFormData(initialForm)

            // Refresh table data
            await fetchParkingData()

        } catch (err) {
            console.error('Parking slot saving error:', err)

            setError(
                err.response?.data?.message ||
                'Unable to save parking slot.'
            )

        } finally {
            setSaving(false)
        }
    }

    // =================================
    // CANCEL FORM
    // =================================

    const handleCancel = () => {
        setShowForm(false)
        setEditingId(null)
        setFormData(initialForm)
        setError('')
    }

    // =================================
    // CALCULATE SUMMARY
    // =================================

    const totalSlots = parkingSlots.length

    const occupiedSlots = parkingSlots.filter(
        slot => slot.isOccupied
    ).length

    const availableSlots = totalSlots - occupiedSlots

    // =================================
    // PAGE UI
    // =================================

    return (
        <div className="parking-management-page">

            {/* Page Heading */}

            <div className="dashboard-heading-row">

                <div>
                    <span className="parking-eyebrow">
                        PARKING MANAGEMENT
                    </span>

                    <h1 className="dashboard-title">
                        Parking Slots
                    </h1>

                    <p className="dashboard-subtitle">
                        Manage parking slots and monitor their availability.
                    </p>
                </div>

                <button
                    className="refresh-button"
                    onClick={fetchParkingData}
                    disabled={loading}
                >
                    ↻ Refresh
                </button>

            </div>

            {/* Success Message */}

            {success && (
                <div className="success-message">
                    {success}
                </div>
            )}

            {/* Error Message */}

            {error && (
                <div className="error-message">
                    {error}
                </div>
            )}

            {/* Summary Cards */}

            <section className="parking-slot-summary">

                <div className="parking-slot-summary-card">
                    <span>Total Parking Slots</span>
                    <h2>{totalSlots}</h2>
                </div>

                <div className="parking-slot-summary-card available">
                    <span>Available Slots</span>
                    <h2>{availableSlots}</h2>
                </div>

                <div className="parking-slot-summary-card occupied">
                    <span>Occupied Slots</span>
                    <h2>{occupiedSlots}</h2>
                </div>

            </section>

            {/* Add / Edit Parking Slot Form */}

            {showForm && (

                <section className="parking-section">

                    <div className="parking-section-heading">

                        <div>
                            <h2>
                                {editingId !== null
                                    ? 'Edit Parking Slot'
                                    : 'Add Parking Slot'}
                            </h2>

                            <p>
                                Enter the parking slot information below.
                            </p>
                        </div>

                    </div>

                    <form
                        className="parking-floor-form"
                        onSubmit={handleSubmit}
                    >

                        {/* Slot Number */}

                        <div className="form-group">

                            <label htmlFor="slotNumber">
                                Slot Number
                            </label>

                            <input
                                id="slotNumber"
                                type="text"
                                name="slotNumber"
                                value={formData.slotNumber}
                                onChange={handleInputChange}
                                placeholder="Example: A01"
                                required
                            />

                        </div>

                        {/* Parking Zone */}

                        <div className="form-group">

                            <label htmlFor="parkingZoneId">
                                Select Parking Zone
                            </label>

                            <select
                                id="parkingZoneId"
                                name="parkingZoneId"
                                value={formData.parkingZoneId}
                                onChange={handleInputChange}
                                required
                            >

                                <option value="">
                                    Select a parking zone
                                </option>

                                {parkingZones.map((zone) => (

                                    <option
                                        key={zone.id}
                                        value={zone.id}
                                    >
                                        {zone.parkingFloorName
                                            ? `${zone.parkingFloorName} - `
                                            : ''}
                                        {zone.name}
                                    </option>

                                ))}

                            </select>

                        </div>

                        {/* Form Buttons */}

                        <div className="form-actions">

                            <button
                                type="submit"
                                disabled={saving}
                            >
                                {saving
                                    ? 'Saving...'
                                    : editingId !== null
                                        ? 'Update Slot'
                                        : 'Save Slot'}
                            </button>

                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                        </div>

                    </form>

                </section>

            )}

            {/* Parking Slots Table */}

            <section className="parking-section">

                <div className="parking-section-heading">

                    <div>
                        <h2>Parking Slots List</h2>

                        <p>
                            View and manage all registered parking slots.
                        </p>
                    </div>

                    <button
                        className="refresh-button"
                        onClick={handleAddSlot}
                    >
                        + Add Parking Slot
                    </button>

                </div>

                {loading ? (

                    <p>Loading parking slots...</p>

                ) : parkingSlots.length === 0 ? (

                    <p>No parking slots found.</p>

                ) : (

                    <div className="parking-table-wrapper">

                        <table className="parking-table">

                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Slot Number</th>
                                    <th>Parking Floor</th>
                                    <th>Parking Zone</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {parkingSlots.map((slot) => (

                                    <tr key={slot.id}>

                                        <td>{slot.id}</td>

                                        <td>{slot.slotNumber}</td>

                                        <td>
                                            {slot.parkingFloorName || '-'}
                                        </td>

                                        <td>
                                            {slot.zoneName || '-'}
                                        </td>

                                        <td>

                                            <span
                                                className={
                                                    slot.isOccupied
                                                        ? 'parking-slot-status occupied'
                                                        : 'parking-slot-status available'
                                                }
                                            >
                                                {slot.isOccupied
                                                    ? 'Occupied'
                                                    : 'Available'}
                                            </span>

                                        </td>

                                        <td>

                                            <button
                                                onClick={() => handleEditSlot(slot)}
                                            >
                                                Edit
                                            </button>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </section>

        </div>
    )
}

export default ParkingSlotsManagement
