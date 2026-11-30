import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

function BookingList() {
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');

  useEffect(() => {
    fetchVehicles();
    fetchBookings();
  }, [statusFilter, vehicleFilter]);

  const fetchVehicles = async () => {
    try {
      const response = await api.get('/vehicles');
      // Handle both paginated and non-paginated responses
      setVehicles(response.data.data || response.data);
    } catch (err) {
      console.error('Failed to load vehicles:', err);
    }
  };

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (vehicleFilter) params.vehicle_id = vehicleFilter;

      const response = await api.get('/bookings', { params });
      // Handle both paginated and non-paginated responses
      setBookings(response.data.data || response.data);
      setError(null);
    } catch (err) {
      setError('Failed to load bookings');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;

    try {
      await api.post(`/bookings/${id}/cancel`);
      fetchBookings();
    } catch (err) {
      alert('Failed to cancel booking: ' + (err.response?.data?.message || err.message));
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return '₱' + parseFloat(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  if (loading) return <div className="loading">Loading bookings...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="booking-list">
      <div className="page-header">
        <h1>Bookings</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link to="/bookings/calendar" className="btn btn-secondary">
            Calendar View
          </Link>
          <Link to="/bookings/create" className="btn btn-primary">
            + New Booking
          </Link>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label htmlFor="statusFilter">Status:</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="vehicleFilter">Vehicle:</label>
          <select
            id="vehicleFilter"
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
          >
            <option value="">All Vehicles</option>
            {vehicles.map(vehicle => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.name} - {vehicle.plate_number}
              </option>
            ))}
          </select>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="empty-state">
          <p>No bookings found.</p>
          <Link to="/bookings/create" className="btn btn-primary">
            Create First Booking
          </Link>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Vehicle</th>
                <th>Destination</th>
                <th>Pickup</th>
                <th>Return</th>
                <th>Total</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td><strong>{booking.customer?.name || 'N/A'}</strong></td>
                  <td>
                    {booking.vehicle?.name || 'N/A'}
                    <br />
                    <small className="text-muted">{booking.vehicle?.plate_number}</small>
                  </td>
                  <td>{booking.destination}</td>
                  <td>{formatDate(booking.scheduled_pickup)}</td>
                  <td>{formatDate(booking.scheduled_return)}</td>
                  <td><strong>{formatCurrency(booking.total_amount)}</strong></td>
                  <td>
                    <span className={`badge badge-${booking.status}`}>
                      {booking.status}
                    </span>
                  </td>
                  <td className="actions">
                    <Link to={`/bookings/${booking.id}/edit`} className="btn btn-sm btn-secondary">
                      Edit
                    </Link>
                    {(booking.status === 'scheduled' || booking.status === 'ongoing') && (
                      <button
                        onClick={() => handleCancel(booking.id)}
                        className="btn btn-sm btn-danger"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default BookingList;
