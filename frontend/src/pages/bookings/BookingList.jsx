import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import SkeletonTable from '../../components/common/SkeletonTable';
import './BookingList.css';

function BookingList() {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [view, setView] = useState('active');
  const [statusFilter, setStatusFilter] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const statusesForView = view === 'active'
    ? ['scheduled', 'ongoing']
    : ['completed', 'cancelled'];
  const statusOptions = view === 'active'
    ? [
        { value: 'scheduled', label: 'Scheduled' },
        { value: 'ongoing', label: 'Ongoing' },
      ]
    : [
        { value: 'completed', label: 'Completed' },
        { value: 'cancelled', label: 'Cancelled' },
      ];

  useEffect(() => {
    fetchVehicles();
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [view, statusFilter, vehicleFilter, currentPage]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredBookings(bookings);
      return;
    }

    const query = searchQuery.toLowerCase();
    setFilteredBookings(bookings.filter(booking => {
      const customerName = booking.customer?.name?.toLowerCase() || '';
      const destination = booking.destination?.toLowerCase() || '';
      const vehicleName = booking.vehicle?.name?.toLowerCase() || '';
      const plateNumber = booking.vehicle?.plate_number?.toLowerCase() || '';

      return customerName.includes(query) ||
        destination.includes(query) ||
        vehicleName.includes(query) ||
        plateNumber.includes(query);
    }));
  }, [searchQuery, bookings]);

  useEffect(() => {
    if (!selectedBooking) return undefined;
    const handleKeyDown = event => {
      if (event.key === 'Escape') setSelectedBooking(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedBooking]);

  const fetchVehicles = async () => {
    try {
      const response = await api.get('/vehicles');
      setVehicles(response.data.data || response.data);
    } catch (err) {
      console.error('Failed to load vehicles:', err);
    }
  };

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        statuses: statusesForView,
      };
      if (statusFilter) params.status = statusFilter;
      if (vehicleFilter) params.vehicle_id = vehicleFilter;

      const response = await api.get('/bookings', { params });
      if (response.data.data) {
        setBookings(response.data.data);
        setFilteredBookings(response.data.data);
        setCurrentPage(response.data.current_page || 1);
        setTotalPages(response.data.last_page || 1);
        setTotal(response.data.total || 0);
      } else {
        const data = Array.isArray(response.data) ? response.data : [];
        setBookings(data);
        setFilteredBookings(data);
        setTotalPages(1);
        setTotal(data.length);
      }
      setError(null);
    } catch (err) {
      setError('Failed to load bookings');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewChange = nextView => {
    if (nextView === view) return;
    setView(nextView);
    setStatusFilter('');
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('');
    setVehicleFilter('');
    setCurrentPage(1);
  };

  const handleCancel = async id => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await api.post(`/bookings/${id}/cancel`);
      fetchBookings();
    } catch (err) {
      alert('Failed to cancel booking: ' + (err.response?.data?.message || err.message));
    }
  };

  const formatDate = dateString => new Date(dateString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const formatCurrency = amount => '\u20B1' + parseFloat(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const renderViewTabs = () => (
    <div className="booking-view-tabs" role="group" aria-label="Booking category">
      <button
        type="button"
        aria-pressed={view === 'active'}
        className={`booking-view-tab ${view === 'active' ? 'is-active' : ''}`}
        onClick={() => handleViewChange('active')}
      >
        <span>Active</span>
        <small>Scheduled and ongoing</small>
      </button>
      <button
        type="button"
        aria-pressed={view === 'history'}
        className={`booking-view-tab ${view === 'history' ? 'is-active' : ''}`}
        onClick={() => handleViewChange('history')}
      >
        <span>History</span>
        <small>Completed and cancelled</small>
      </button>
    </div>
  );

  const header = (
    <div className="page-header">
      <div className="booking-list-heading">
        <h1>Bookings</h1>
        <p>Manage current rentals and review past bookings.</p>
      </div>
      <div className="header-actions">
        <Link to="/bookings/calendar" className="btn btn-secondary">Calendar View</Link>
        <Link to="/bookings/create" className="btn btn-primary">+ New Booking</Link>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="booking-list">
        {header}
        {renderViewTabs()}
        <SkeletonTable rows={8} />
      </div>
    );
  }

  if (error) {
    return <div className="booking-list"><div className="booking-list-error">{error}</div></div>;
  }

  const hasFilters = Boolean(searchQuery || statusFilter || vehicleFilter);

  return (
    <div className="booking-list">
      {header}
      {renderViewTabs()}

      <div className="filters">
        <div className="filter-group search-group">
          <label htmlFor="searchQuery">Search</label>
          <input
            type="text"
            id="searchQuery"
            placeholder="Search customer, vehicle, destination..."
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
          />
        </div>

        <div className="filter-group">
          <label htmlFor="statusFilter">Status</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={event => {
              setStatusFilter(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">All {view === 'active' ? 'Active' : 'History'}</option>
            {statusOptions.map(option => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="vehicleFilter">Vehicle</label>
          <select
            id="vehicleFilter"
            value={vehicleFilter}
            onChange={event => {
              setVehicleFilter(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">All Vehicles</option>
            {vehicles.map(vehicle => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.name} - {vehicle.plate_number}
              </option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <button type="button" onClick={clearFilters} className="btn btn-secondary clear-filters">
            Clear Filters
          </button>
        )}
      </div>

      {searchQuery && (
        <div className="booking-search-result" role="status">
          Showing {filteredBookings.length} result(s) on this page for “{searchQuery}”.
        </div>
      )}

      {filteredBookings.length === 0 ? (
        <div className="empty-state">
          <h2>{hasFilters ? 'No matching bookings' : view === 'active' ? 'No active bookings' : 'No booking history yet'}</h2>
          <p>{hasFilters
            ? 'Try changing your search or filters.'
            : view === 'active'
              ? 'Scheduled and ongoing bookings will appear here.'
              : 'Completed and cancelled bookings will appear here.'}</p>
          {view === 'active' && !hasFilters && (
            <Link to="/bookings/create" className="btn btn-primary">Create a Booking</Link>
          )}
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
              {filteredBookings.map(booking => (
                <tr key={booking.id}>
                  <td><strong>{booking.customer?.name || 'N/A'}</strong></td>
                  <td>
                    {booking.vehicle?.name || 'N/A'}
                    <br />
                    <small className="text-muted">{booking.vehicle?.plate_number}</small>
                  </td>
                  <td>{booking.destination || '—'}</td>
                  <td>{formatDate(booking.scheduled_pickup)}</td>
                  <td>{formatDate(booking.scheduled_return)}</td>
                  <td><strong>{formatCurrency(booking.total_amount)}</strong></td>
                  <td><span className={`badge badge-${booking.status}`}>{booking.status}</span></td>
                  <td className="actions">
                    {view === 'history' ? (
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(booking)}
                        className="btn btn-sm btn-secondary"
                      >
                        View
                      </button>
                    ) : (
                      <>
                        <Link to={`/bookings/${booking.id}/edit`} className="btn btn-sm btn-secondary">Edit</Link>
                        <button type="button" onClick={() => handleCancel(booking.id)} className="btn btn-sm btn-danger">
                          Cancel
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
            disabled={currentPage === 1}
            className="btn btn-sm btn-secondary"
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {currentPage} of {totalPages} ({total} total)
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
            disabled={currentPage >= totalPages}
            className="btn btn-sm btn-secondary"
          >
            Next
          </button>
        </div>
      )}

      {selectedBooking && (
        <div
          className="booking-detail-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setSelectedBooking(null);
          }}
        >
          <section className="booking-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="booking-detail-title">
            <header className="booking-detail-header">
              <div>
                <p>Booking history</p>
                <h2 id="booking-detail-title">Booking details</h2>
              </div>
              <button type="button" className="booking-detail-close" aria-label="Close details" onClick={() => setSelectedBooking(null)}>
                ×
              </button>
            </header>
            <div className="booking-detail-status">
              <span className={`badge badge-${selectedBooking.status}`}>{selectedBooking.status}</span>
              <span>Booking #{selectedBooking.id}</span>
            </div>
            <dl className="booking-detail-grid">
              <div><dt>Customer</dt><dd>{selectedBooking.customer?.name || 'N/A'}</dd></div>
              <div><dt>Contact</dt><dd>{selectedBooking.customer?.contact_number || '—'}</dd></div>
              <div><dt>Vehicle</dt><dd>{selectedBooking.vehicle?.name || 'N/A'}</dd></div>
              <div><dt>Plate number</dt><dd>{selectedBooking.vehicle?.plate_number || '—'}</dd></div>
              <div><dt>Destination</dt><dd>{selectedBooking.destination || '—'}</dd></div>
              <div><dt>Pickup</dt><dd>{formatDate(selectedBooking.scheduled_pickup)}</dd></div>
              <div><dt>Return</dt><dd>{formatDate(selectedBooking.scheduled_return)}</dd></div>
              <div><dt>Total amount</dt><dd>{formatCurrency(selectedBooking.total_amount)}</dd></div>
            </dl>
            {selectedBooking.notes && (
              <div className="booking-detail-notes">
                <h3>Notes</h3>
                <p>{selectedBooking.notes}</p>
              </div>
            )}
            <footer className="booking-detail-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedBooking(null)}>Close</button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}

export default BookingList;
