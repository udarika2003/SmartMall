
import { useEffect, useMemo, useState } from 'react';
import { getParkingDetectionEvents } from '../../services/parkingService';

import './DetectionEventsManagement.css';

function DetectionEventsManagement() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [matchFilter, setMatchFilter] = useState('All');
  const [cameraFilter, setCameraFilter] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Load detection events
  const loadEvents = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await getParkingDetectionEvents();
      setEvents(response.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Failed to load detection events.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  // Summary counts
  const totalEvents = events.length;
  const matchedEvents = events.filter(e => e.isMatched).length;
  const unmatchedEvents = totalEvents - matchedEvents;

  // Filter events
  const filteredEvents = useMemo(() => {
    return events.filter(event => {
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        !searchValue ||
        event.rawLicensePlate?.toLowerCase().includes(searchValue) ||
        event.normalizedLicensePlate?.toLowerCase().includes(searchValue) ||
        event.cameraName?.toLowerCase().includes(searchValue) ||
        event.cameraCode?.toLowerCase().includes(searchValue);

      const matchesStatus =
        matchFilter === 'All' ||
        (matchFilter === 'Matched' && event.isMatched) ||
        (matchFilter === 'Unmatched' && !event.isMatched);

      const matchesCamera =
        cameraFilter === 'All' ||
        event.cameraRole?.toLowerCase() === cameraFilter.toLowerCase();

      return matchesSearch && matchesStatus && matchesCamera;
    });
  }, [events, search, matchFilter, cameraFilter]);

  const formatDate = (date) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleString();
  };

  const formatConfidence = (confidence) => {
    if (confidence === null || confidence === undefined) {
      return 'N/A';
    }

    return `${(Number(confidence) * 100).toFixed(1)}%`;
  };

  const getCameraClass = (role) => {
    switch (role?.toLowerCase()) {
      case 'entry':
        return 'entry';
      case 'exit':
        return 'exit';
      case 'tracking':
        return 'tracking';
      default:
        return 'other';
    }
  };

  return (
    <div className="detection-page">

      {/* Page Header */}
      <div className="detection-header">
        <div>
          <h1>Detection Events</h1>
          <p>
            Monitor vehicle detections recorded by ANPR cameras.
          </p>
        </div>

        <button
          className="detection-refresh-btn"
          onClick={loadEvents}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="detection-summary-grid">

        <div className="detection-summary-card">
          <div className="summary-icon total-icon">
            <span>▤</span>
          </div>
          <div>
            <p>Total Events</p>
            <h2>{totalEvents}</h2>
          </div>
        </div>

        <div className="detection-summary-card">
          <div className="summary-icon matched-icon">
            <span>✓</span>
          </div>
          <div>
            <p>Matched Events</p>
            <h2>{matchedEvents}</h2>
          </div>
        </div>

        <div className="detection-summary-card">
          <div className="summary-icon unmatched-icon">
            <span>!</span>
          </div>
          <div>
            <p>Unmatched Events</p>
            <h2>{unmatchedEvents}</h2>
          </div>
        </div>

      </div>

      {/* Error Message */}
      {error && (
        <div className="detection-error">
          {error}
          <button onClick={loadEvents}>Try Again</button>
        </div>
      )}

      {/* Event Details */}
      {selectedEvent && (
        <div
          className="detection-modal-overlay"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="detection-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="detection-modal-header">
              <div>
                <h2>Detection Details</h2>
                <p>Event ID: #{selectedEvent.id}</p>
              </div>

              <button
                className="detection-close-btn"
                onClick={() => setSelectedEvent(null)}
              >
                ×
              </button>
            </div>

            <div className="detection-detail-grid">

              <div className="detail-item">
                <label>Vehicle Number Plate</label>
                <strong>{selectedEvent.rawLicensePlate || 'N/A'}</strong>
              </div>

              <div className="detail-item">
                <label>Normalized Plate</label>
                <strong>
                  {selectedEvent.normalizedLicensePlate || 'N/A'}
                </strong>
              </div>

              <div className="detail-item">
                <label>Camera Name</label>
                <strong>{selectedEvent.cameraName || 'N/A'}</strong>
              </div>

              <div className="detail-item">
                <label>Camera Code</label>
                <strong>{selectedEvent.cameraCode || 'N/A'}</strong>
              </div>

              <div className="detail-item">
                <label>Camera Role</label>
                <strong>{selectedEvent.cameraRole || 'N/A'}</strong>
              </div>

              <div className="detail-item">
                <label>Detection Confidence</label>
                <strong>
                  {formatConfidence(selectedEvent.confidence)}
                </strong>
              </div>

              <div className="detail-item">
                <label>Detection Date & Time</label>
                <strong>{formatDate(selectedEvent.detectedAt)}</strong>
              </div>

              <div className="detail-item">
                <label>Vehicle ID</label>
                <strong>{selectedEvent.vehicleId ?? 'N/A'}</strong>
              </div>

              <div className="detail-item">
                <label>Parking Session ID</label>
                <strong>{selectedEvent.parkingSessionId ?? 'N/A'}</strong>
              </div>

              <div className="detail-item">
                <label>Match Status</label>
                <span className={`detection-status ${
                  selectedEvent.isMatched ? 'matched' : 'unmatched'
                }`}>
                  {selectedEvent.isMatched ? 'Matched' : 'Unmatched'}
                </span>
              </div>

              <div className="detail-item full-width">
                <label>Processing Message</label>
                <p>
                  {selectedEvent.processingMessage || 'No message available.'}
                </p>
              </div>

              {selectedEvent.imageReference && (
                <div className="detail-item full-width">
                  <label>Image Reference</label>
                  <p className="image-reference">
                    {selectedEvent.imageReference}
                  </p>
                </div>
              )}

            </div>

            <div className="detection-modal-footer">
              <button onClick={() => setSelectedEvent(null)}>
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Detection Records */}
      <div className="detection-table-card">

        <div className="detection-table-header">
          <div>
            <h2>All Detection Records</h2>
            <p>View and monitor ANPR detection activities.</p>
          </div>
        </div>

        {/* Filters */}
        <div className="detection-filters">

          <div className="detection-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search plate or camera..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={matchFilter}
            onChange={(e) => setMatchFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Matched">Matched</option>
            <option value="Unmatched">Unmatched</option>
          </select>

          <select
            value={cameraFilter}
            onChange={(e) => setCameraFilter(e.target.value)}
          >
            <option value="All">All Camera Roles</option>
            <option value="Entry">Entry</option>
            <option value="Exit">Exit</option>
            <option value="Tracking">Tracking</option>
          </select>

        </div>

        {/* Table */}
        {loading ? (
          <div className="detection-message">
            Loading detection events...
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="detection-message">
            No detection events found.
          </div>
        ) : (

          <div className="detection-table-wrapper">
            <table className="detection-table">

              <thead>
                <tr>
                  <th>Event ID</th>
                  <th>Vehicle Number</th>
                  <th>Camera</th>
                  <th>Camera Role</th>
                  <th>Confidence</th>
                  <th>Detected At</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredEvents.map(event => (
                  <tr key={event.id}>

                    <td>#{event.id}</td>

                    <td className="detection-plate">
                      {event.rawLicensePlate || 'N/A'}
                    </td>

                    <td>
                      <div className="camera-info">
                        <strong>{event.cameraName || 'N/A'}</strong>
                        <small>{event.cameraCode || 'N/A'}</small>
                      </div>
                    </td>

                    <td>
                      <span className={`camera-role ${getCameraClass(event.cameraRole)}`}>
                        {event.cameraRole || 'N/A'}
                      </span>
                    </td>

                    <td>{formatConfidence(event.confidence)}</td>

                    <td>{formatDate(event.detectedAt)}</td>

                    <td>
                      <span className={`detection-status ${
                        event.isMatched ? 'matched' : 'unmatched'
                      }`}>
                        {event.isMatched ? 'Matched' : 'Unmatched'}
                      </span>
                    </td>

                    <td>
                      <button
                        className="detection-view-btn"
                        onClick={() => setSelectedEvent(event)}
                      >
                        View Details
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

        {!loading && (
          <div className="detection-table-footer">
            Showing {filteredEvents.length} of {totalEvents} events
          </div>
        )}

      </div>

    </div>
  );
}

export default DetectionEventsManagement;
