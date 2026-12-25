
import { useEffect, useState } from 'react';
import {
  getParkingRates,
  createParkingRate,
  updateParkingRate,
  updateParkingRateStatus
} from '../../services/parkingService';

import './ParkingRatesManagement.css';

const emptyForm = {
  rateName: '',
  hourlyRate: '',
  effectiveFrom: '',
  effectiveTo: '',
  isActive: true
};

function ParkingRatesManagement() {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // Load parking rates
  const loadRates = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await getParkingRates();
      setRates(response.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Failed to load parking rates.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRates();
  }, []);

  // Update form values
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Open create form
  const handleAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError('');
  };

  // Open edit form
  const handleEdit = (rate) => {
    setEditingId(rate.id);

    setForm({
      rateName: rate.rateName || '',
      hourlyRate: rate.hourlyRate ?? '',
      effectiveFrom: rate.effectiveFrom
        ? rate.effectiveFrom.substring(0, 10)
        : '',
      effectiveTo: rate.effectiveTo
        ? rate.effectiveTo.substring(0, 10)
        : '',
      isActive: rate.isActive
    });

    setShowForm(true);
    setError('');
  };

  // Save new or updated rate
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.rateName.trim()) {
      setError('Rate name is required.');
      return;
    }

    if (Number(form.hourlyRate) <= 0) {
      setError('Hourly rate must be greater than zero.');
      return;
    }

    if (!form.effectiveFrom) {
      setError('Effective From date is required.');
      return;
    }

    if (
      form.effectiveTo &&
      form.effectiveTo < form.effectiveFrom
    ) {
      setError('Effective To cannot be earlier than Effective From.');
      return;
    }



    const payload = {
      rateName: form.rateName.trim(),
      hourlyRate: Number(form.hourlyRate),

      effectiveFrom: `${form.effectiveFrom}T00:00:00Z`,

      effectiveTo: form.effectiveTo
        ? `${form.effectiveTo}T23:59:59Z`
        : null,

      isActive: form.isActive
    };

    try {
      setSaving(true);

      if (editingId) {
        await updateParkingRate(editingId, payload);
      } else {
        await createParkingRate(payload);
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await loadRates();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to save parking rate.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Activate or deactivate rate
  const handleStatusChange = async (rate) => {
    const newStatus = !rate.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? 'activate' : 'deactivate'
      } ${rate.rateName}?`
    );

    if (!confirmed) return;

    try {
      setError('');
      await updateParkingRateStatus(rate.id, newStatus);
      await loadRates();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update rate status.'
      );
    }
  };

  // Search rates
  const filteredRates = rates.filter((rate) =>
    rate.rateName?.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = rates.filter((rate) => rate.isActive).length;

  const formatDate = (date) => {
    if (!date) return 'No end date';

    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="parking-rates-page">

      {/* Page Header */}
      <div className="parking-rates-header">
        <div>
          <h1>Parking Rates</h1>
          <p>Manage parking charges and effective periods.</p>
        </div>

        <button className="rate-add-btn" onClick={handleAdd}>
          + Add New Rate
        </button>
      </div>

      {/* Summary Cards */}
      <div className="rate-summary-grid">

        <div className="rate-summary-card">
          <span>Total Rates</span>
          <h2>{rates.length}</h2>
        </div>

        <div className="rate-summary-card">
          <span>Active Rates</span>
          <h2>{activeCount}</h2>
        </div>

        <div className="rate-summary-card">
          <span>Inactive Rates</span>
          <h2>{rates.length - activeCount}</h2>
        </div>

      </div>

      {/* Error Message */}
      {error && (
        <div className="rate-error">
          {error}
        </div>
      )}

      {/* Rate Form */}
      {showForm && (
        <div className="rate-form-card">

          <div className="rate-form-header">
            <h2>
              {editingId ? 'Edit Parking Rate' : 'Add Parking Rate'}
            </h2>

            <button
              type="button"
              className="rate-close-btn"
              onClick={() => {
                setShowForm(false);
                setError('');
              }}
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="rate-form-grid">

              <div className="rate-field">
                <label>Rate Name *</label>
                <input
                  type="text"
                  name="rateName"
                  value={form.rateName}
                  onChange={handleChange}
                  placeholder="Example: CarStandard"
                  required
                />
              </div>

              <div className="rate-field">
                <label>Hourly Rate (Rs.) *</label>
                <input
                  type="number"
                  name="hourlyRate"
                  value={form.hourlyRate}
                  onChange={handleChange}
                  placeholder="Enter hourly rate"
                  min="0.01"
                  step="0.01"
                  required
                />
              </div>

              <div className="rate-field">
                <label>Effective From *</label>
                <input
                  type="date"
                  name="effectiveFrom"
                  value={form.effectiveFrom}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="rate-field">
                <label>Effective To</label>
                <input
                  type="date"
                  name="effectiveTo"
                  value={form.effectiveTo}
                  onChange={handleChange}
                />
                <small>Leave empty if there is no end date.</small>
              </div>

            </div>

            <label className="rate-active-checkbox">
              <input
                type="checkbox"
                name="isActive"
                checked={form.isActive}
                onChange={handleChange}
              />
              Active Rate
            </label>

            <div className="rate-form-actions">

              <button
                type="button"
                className="rate-cancel-btn"
                onClick={() => {
                  setShowForm(false);
                  setError('');
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="rate-save-btn"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Rate'
                    : 'Save Rate'}
              </button>

            </div>

          </form>
        </div>
      )}

      {/* Rate List */}
      <div className="rate-table-card">

        <div className="rate-table-header">
          <div>
            <h2>All Parking Rates</h2>
            <p>View and manage existing parking rates.</p>
          </div>

          <input
            type="text"
            className="rate-search"
            placeholder="Search rate name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="rate-message">
            Loading parking rates...
          </div>
        ) : filteredRates.length === 0 ? (
          <div className="rate-message">
            No parking rates found.
          </div>
        ) : (

          <div className="rate-table-wrapper">
            <table className="rate-table">

              <thead>
                <tr>
                  <th>Rate Name</th>
                  <th>Hourly Rate</th>
                  <th>Effective From</th>
                  <th>Effective To</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredRates.map((rate) => (
                  <tr key={rate.id}>

                    <td className="rate-name">
                      {rate.rateName}
                    </td>

                    <td>
                      Rs. {Number(rate.hourlyRate).toFixed(2)}
                    </td>

                    <td>
                      {formatDate(rate.effectiveFrom)}
                    </td>

                    <td>
                      {formatDate(rate.effectiveTo)}
                    </td>

                    <td>
                      <span
                        className={`rate-status ${
                          rate.isActive ? 'active' : 'inactive'
                        }`}
                      >
                        {rate.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td>
                      <div className="rate-actions">

                        <button
                          className="rate-edit-btn"
                          onClick={() => handleEdit(rate)}
                        >
                          Edit
                        </button>

                        <button
                          className={
                            rate.isActive
                              ? 'rate-deactivate-btn'
                              : 'rate-activate-btn'
                          }
                          onClick={() => handleStatusChange(rate)}
                        >
                          {rate.isActive ? 'Deactivate' : 'Activate'}
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </div>

    </div>
  );
}

export default ParkingRatesManagement;
