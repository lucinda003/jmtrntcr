import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import SkeletonTable from '../../components/common/SkeletonTable';

function BookingList() {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchVehicles();
    fetchBookings();
  }, [statusFilter, vehicleFilter, currentPage]);

  useEffect(() => {
    // Apply search filter locally
    if (!searchQuery.trim()) {
      setFilteredBookings(bookings);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = bookings.filter(booking => {
      const customerName = booking.customer?.name?.toLowerCase() || '';
      const destination = booking.destination?.toLowerCase() || '';
      const vehicleName = booking.vehicle?.name?.toLowerCase() || '';
      const plateNumber = booking.vehicle?.plate_number?.toLowerCase() || '';
      
      return customerName.includes(query) || 
             destination.includes(query) ||
             vehicleName.includes(query) ||
             plateNumber.includes(query);
    });

    setFilteredBookings(filtered);
  }, [searchQuery, bookings]);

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
      const params = { page: currentPage };
      if (statusFilter) params.status = statusFilter;
      if (vehicleFilter) params.vehicle_id = vehicleFilter;

      const response = await api.get('/bookings', { params });
      
      // Handle paginated response
      if (response.data.data) {
        setBookings(response.data.data);
        setFilteredBookings(response.data.data);
        setCurrentPage(response.data.current_page);
        setTotalPages(response.data.last_page);
        setTotal(response.data.total);
      } else {
        // Fallback for non-paginated
        setBookings(response.data);
        setFilteredBookings(response.data);
      }
      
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

  if (loading) return (
    <div className="booking-list">
      <div className="page-header">
        <h1>Bookings</h1>
        <div className="header-actions">
          <Link to="/bookings/calendar" className="btn btn-secondary">
            📅 Calendar View
          </Link>
          <Link to="/bookings/create" className="btn btn-primary">
            + New Booking
          </Link>
        </div>
      </div>
      <SkeletonTable rows={10} />
    </div>
  );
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
        <div className="filter-group" style={{ flex: 2 }}>
          <label htmlFor="searchQuery">🔍 Search:</label>
          <input
            type="text"
            id="searchQuery"
            placeholder="Search by customer, vehicle, destination..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>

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
        
        {(searchQuery || statusFilter || vehicleFilter) && (
          <button 
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('');
              setVehicleFilter('');
            }}
            className="btn btn-secondary"
            style={{ alignSelf: 'flex-end', whiteSpace: 'nowrap' }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {searchQuery && (
        <div style={{ 
          padding: '0.75rem 1rem', 
          background: '#f0f9ff', 
          borderRadius: '6px',
          marginBottom: '1rem',
          border: '1px solid #bae6fd'
        }}>
          <span style={{ color: '#0369a1', fontSize: '0.875rem' }}>
            Found <strong>{filteredBookings.length}</strong> booking(s) matching "{searchQuery}"
          </span>
        </div>
      )}

      {filteredBookings.length === 0 ? (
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
              {filteredBookings.map((booking) => (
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

      {/* Pagination Controls */}
      <div className="pagination">
        <button 
          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
          disabled={currentPage === 1}
          className="btn btn-sm btn-secondary"
        >
          ← Previous
        </button>
        
        <span className="pagination-info">
          Page {currentPage} of {totalPages || 1} ({total || filteredBookings.length} total)
        </span>
        
        <button 
          onClick={() => setCurrentPage(prev => Math.min(totalPages || 1, prev + 1))}
          disabled={currentPage >= totalPages}
          className="btn btn-sm btn-secondary"
        >
          Next →
        </button>
      </div>
    </div>
  );
}

export default BookingList;
