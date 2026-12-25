
import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';

import { getParkingReports } from '../../services/parkingService';
import './ParkingReportsManagement.css';

const COLORS = ['#16a34a', '#f59e0b', '#3b82f6'];

function formatDuration(minutes = 0) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = Math.round(minutes % 60);

  return `${hours}h ${remainingMinutes}m`;
}

function SummaryCard({ title, value, subtitle, color }) {
  return (
    <div className="report-summary-card">
      <div className="report-card-heading">
        <span>{title}</span>
        <span
          className="report-card-indicator"
          style={{ backgroundColor: color }}
        />
      </div>

      <h2>{value}</h2>
      <p>{subtitle}</p>
    </div>
  );
}

export default function ParkingReportsManagement() {
  const [reports, setReports] = useState(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadReports = async (filters = {}) => {
    try {
      setLoading(true);
      setError('');

      const response = await getParkingReports(filters);
      setReports(response.data);
    } catch (err) {
      console.error('Failed to load parking reports:', err);

      setError(
        err.response?.data?.message ||
        'Unable to load parking reports. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleFilter = () => {
    if (fromDate && toDate && fromDate > toDate) {
      setError('From date cannot be later than To date.');
      return;
    }

    const filters = {};

    if (fromDate) filters.fromDate = fromDate;
    if (toDate) filters.toDate = toDate;

    loadReports(filters);
  };

  const handleReset = () => {
    setFromDate('');
    setToDate('');
    loadReports();
  };

  const handleExportCSV = () => {
    if (!reports) return;

    const rows = [
      ['Parking Reports'],
      ['From Date', reports.dateRange.fromDate || 'All'],
      ['To Date', reports.dateRange.toDate || 'All'],
      [],
      ['Parking Session Summary'],
      ['Total Sessions', reports.sessionSummary.totalSessions],
      ['Active Sessions', reports.sessionSummary.activeSessions],
      ['Completed Sessions', reports.sessionSummary.completedSessions],
      ['Average Duration (Minutes)', reports.sessionSummary.averageDurationMinutes],
      [],
      ['Parking Occupancy Summary'],
      ['Total Slots', reports.occupancySummary.totalSlots],
      ['Occupied Slots', reports.occupancySummary.occupiedSlots],
      ['Available Slots', reports.occupancySummary.availableSlots],
      ['Occupancy Percentage', reports.occupancySummary.occupancyPercentage],
      [],
      ['ANPR Detection Summary'],
      ['Total Detections', reports.detectionSummary.totalDetections],
      ['Matched Detections', reports.detectionSummary.matchedDetections],
      ['Unmatched Detections', reports.detectionSummary.unmatchedDetections],
      ['Detection Match Percentage', reports.detectionSummary.detectionMatchPercentage]
    ];

    const csv = rows
      .map(row =>
        row.map(value => {
          const safeValue = String(value ?? '').replace(/"/g, '""');
          return `"${safeValue}"`;
        }).join(',')
      )
      .join('\n');

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'parking-reports.csv';
    link.click();

    URL.revokeObjectURL(url);
  };

  if (loading && !reports) {
    return <div className="parking-reports-loading">Loading parking reports...</div>;
  }

  if (error && !reports) {
    return (
      <div className="parking-reports-error">
        <p>{error}</p>
        <button onClick={() => loadReports()}>Retry</button>
      </div>
    );
  }

  if (!reports) return null;

  const { sessionSummary, occupancySummary, detectionSummary } = reports;

  const sessionChartData = [
    { name: 'Active', value: sessionSummary.activeSessions },
    { name: 'Completed', value: sessionSummary.completedSessions }
  ];

  const occupancyChartData = [
    { name: 'Occupied', value: occupancySummary.occupiedSlots },
    { name: 'Available', value: occupancySummary.availableSlots }
  ];

  const detectionChartData = [
    { name: 'Matched', value: detectionSummary.matchedDetections },
    { name: 'Unmatched', value: detectionSummary.unmatchedDetections }
  ];

  return (
    <div className="parking-reports-page">

      {/* Page Header */}
      <div className="parking-reports-header">
        <div>
          <h2>Parking Reports</h2>
          <p>Monitor parking sessions, occupancy and ANPR activity.</p>
        </div>

        <button
          className="report-export-btn"
          onClick={handleExportCSV}
        >
          Export CSV
        </button>
      </div>

      {/* Date Filter */}
      <div className="report-filter-section">
        <div className="report-filter-field">
          <label>From Date</label>
          <input
            type="date"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
          />
        </div>

        <div className="report-filter-field">
          <label>To Date</label>
          <input
            type="date"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
          />
        </div>

        <button onClick={handleFilter} disabled={loading}>
          {loading ? 'Loading...' : 'Apply Filter'}
        </button>

        <button
          className="report-reset-btn"
          onClick={handleReset}
          disabled={loading}
        >
          Reset
        </button>
      </div>

      {error && <div className="report-inline-error">{error}</div>}

      {/* Session Summary */}
      <section className="report-section">
        <h3>Parking Session Summary</h3>

        <div className="report-summary-grid">
          <SummaryCard
            title="Total Sessions"
            value={sessionSummary.totalSessions}
            subtitle="Sessions in selected period"
            color="#3b82f6"
          />

          <SummaryCard
            title="Active Sessions"
            value={sessionSummary.activeSessions}
            subtitle="Currently active within selected period"
            color="#f59e0b"
          />

          <SummaryCard
            title="Completed Sessions"
            value={sessionSummary.completedSessions}
            subtitle="Successfully checked out"
            color="#16a34a"
          />

          <SummaryCard
            title="Average Duration"
            value={formatDuration(sessionSummary.averageDurationMinutes)}
            subtitle="Completed sessions only"
            color="#8b5cf6"
          />
        </div>

        <div className="report-chart-card">
          <h4>Session Status</h4>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={sessionChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" name="Sessions" fill="#3b82f6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Occupancy Summary */}
      <section className="report-section">
        <h3>Parking Occupancy Summary</h3>

        <div className="report-summary-grid">
          <SummaryCard
            title="Total Slots"
            value={occupancySummary.totalSlots}
            subtitle="All parking slots"
            color="#3b82f6"
          />

          <SummaryCard
            title="Occupied Slots"
            value={occupancySummary.occupiedSlots}
            subtitle="Currently occupied"
            color="#ef4444"
          />

          <SummaryCard
            title="Available Slots"
            value={occupancySummary.availableSlots}
            subtitle="Currently available"
            color="#16a34a"
          />

          <SummaryCard
            title="Occupancy Rate"
            value={`${occupancySummary.occupancyPercentage}%`}
            subtitle="Current occupancy percentage"
            color="#8b5cf6"
          />
        </div>

        <div className="report-chart-card">
          <h4>Current Slot Occupancy</h4>

          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={occupancyChartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {occupancyChartData.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={index === 0 ? '#ef4444' : '#16a34a'}
                  />
                ))}
              </Pie>

              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Detection Summary */}
      <section className="report-section">
        <h3>ANPR Detection Summary</h3>

        <div className="report-summary-grid">
          <SummaryCard
            title="Total Detections"
            value={detectionSummary.totalDetections}
            subtitle="Detection events in selected period"
            color="#3b82f6"
          />

          <SummaryCard
            title="Matched"
            value={detectionSummary.matchedDetections}
            subtitle="Registered vehicles identified"
            color="#16a34a"
          />

          <SummaryCard
            title="Unmatched"
            value={detectionSummary.unmatchedDetections}
            subtitle="Vehicles not matched"
            color="#ef4444"
          />

          <SummaryCard
            title="Match Rate"
            value={`${detectionSummary.detectionMatchPercentage}%`}
            subtitle="Detection matching percentage"
            color="#8b5cf6"
          />
        </div>

        <div className="report-chart-card">
          <h4>ANPR Detection Status</h4>

          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={detectionChartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {detectionChartData.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={index === 0 ? '#16a34a' : '#ef4444'}
                  />
                ))}
              </Pie>

              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>

    </div>
  );
}
