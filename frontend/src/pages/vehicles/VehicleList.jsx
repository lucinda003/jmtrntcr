import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import SkeletonTable from '../../components/common/SkeletonTable';

function VehicleList() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [vehicleBookings, setVehicleBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  useEffect(() => {
    fetchVehicles();
  }, [currentPage]);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const response = await api.get('/vehicles', { 
        params: { page: currentPage } 
      });
      
      // Handle paginated response
      if (response.data.data) {
        setVehicles(response.data.data);
        setCurrentPage(response.data.current_page);
        setTotalPages(response.data.last_page);
        setTotal(response.data.total);
      } else {
        // Fallback for non-paginated
        setVehicles(response.data);
      }
      
      setError(null);
    } catch (err) {
      setError('Failed to load vehicles');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this vehicle?')) return;

    try {
      await api.delete(`/vehicles/${id}`);
      fetchVehicles();
    } catch (err) {
      alert('Failed to delete vehicle: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleViewBookings = async (vehicle) => {
    setSelectedVehicle(vehicle);
    setLoadingBookings(true);
    
    try {
      const response = await api.get('/bookings', {
        params: { vehicle_id: vehicle.id }
      });
      
      const bookings = response.data.data || response.data;
      setVehicleBookings(bookings);
    } catch (err) {
      console.error('Failed to load bookings:', err);
      setVehicleBookings([]);
    } finally {
      setLoadingBookings(false);
    }
  };

  const closeModal = () => {
    setSelectedVehicle(null);
    setVehicleBookings([]);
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

  if (loading) return (
    <div className="vehicle-list">
      <div className="page-header">
        <h1>Vehicles</h1>
        <Link to="/vehicles/create" className="btn btn-primary">
          + Add Vehicle
        </Link>
      </div>
      <SkeletonTable rows={8} />
    </div>
  );
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="vehicle-list">
      <div className="page-header">
        <h1>Vehicles</h1>
        <Link to="/vehicles/create" className="btn btn-primary">
          + Add Vehicle
        </Link>
      </div>

      {vehicles.length === 0 ? (
        <div className="empty-state">
          <p>No vehicles found.</p>
          <Link to="/vehicles/create" className="btn btn-primary">
            Add First Vehicle
          </Link>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Plate Number</th>
                <th>Status</th>
                <th>Odometer</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((vehicle) => (
                <tr key={vehicle.id}>
                  <td><strong>{vehicle.name}</strong></td>
                  <td>{vehicle.plate_number}</td>
                  <td>
                    <span className={`badge badge-${vehicle.status}`}>
                      {vehicle.status}
                    </span>
                  </td>
                  <td>{vehicle.odometer || 'N/A'}</td>
                  <td className="actions">
                    <button
                      onClick={() => handleViewBookings(vehicle)}
                      className="btn btn-sm btn-primary"
                      title="View bookings"
                    >
                      View
                    </button>
                    <Link to={`/vehicles/${vehicle.id}/edit`} className="btn btn-sm btn-secondary">
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(vehicle.id)}
                      className="btn btn-sm btn-danger"
                    >
                      Delete
                    </button>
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
          Page {currentPage} of {totalPages || 1} ({total || vehicles.length} total)
        </span>
        
        <button 
          onClick={() => setCurrentPage(prev => Math.min(totalPages || 1, prev + 1))}
          disabled={currentPage >= totalPages}
          className="btn btn-sm btn-secondary"
        >
          Next →
        </button>
      </div>

      {/* Bookings Modal */}
      {selectedVehicle && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{selectedVehicle.name} - Bookings</h2>
              <button onClick={closeModal} className="modal-close">&times;</button>
            </div>
            
            <div className="modal-body">
              {loadingBookings ? (
                <p>Loading bookings...</p>
              ) : vehicleBookings.length === 0 ? (
                <p className="text-muted">No bookings found for this vehicle.</p>
              ) : (
                <>
                  {/* Current/Ongoing Bookings */}
                  {vehicleBookings.filter(b => b.status === 'ongoing' || b.status === 'scheduled').length > 0 && (
                    <div className="booking-section">
                      <h3>Current Bookings</h3>
                      {vehicleBookings
                        .filter(b => b.status === 'ongoing' || b.status === 'scheduled')
                        .slice(0, 3)
                        .map(booking => (
                          <div key={booking.id} className="booking-card">
                            <div className="booking-header">
                              <strong>{booking.customer?.name || 'N/A'}</strong>
                              <span className={`badge badge-${booking.status}`}>{booking.status}</span>
                            </div>
                            <div className="booking-details">
                              <div><strong>Destination:</strong> {booking.destination}</div>
                              <div><strong>Pickup:</strong> {formatDate(booking.scheduled_pickup)}</div>
                              <div><strong>Return:</strong> {formatDate(booking.scheduled_return)}</div>
                              {booking.customer?.contact_number && (
                                <div><strong>Contact:</strong> {booking.customer.contact_number}</div>
                              )}
                            </div>
                          </div>
                        ))}
                      {vehicleBookings.filter(b => b.status === 'ongoing' || b.status === 'scheduled').length > 3 && (
                        <p className="text-muted" style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                          Showing 3 of {vehicleBookings.filter(b => b.status === 'ongoing' || b.status === 'scheduled').length} bookings
                        </p>
                      )}
                    </div>
                  )}

                  {/* Upcoming Bookings */}
                  {vehicleBookings.filter(b => b.status === 'scheduled' && new Date(b.scheduled_pickup) > new Date()).length > 0 && (
                    <div className="booking-section">
                      <h3>Upcoming Bookings</h3>
                      {vehicleBookings
                        .filter(b => b.status === 'scheduled' && new Date(b.scheduled_pickup) > new Date())
                        .slice(0, 3)
                        .map(booking => (
                          <div key={booking.id} className="booking-card">
                            <div className="booking-header">
                              <strong>{booking.customer?.name || 'N/A'}</strong>
                              <span className={`badge badge-${booking.status}`}>{booking.status}</span>
                            </div>
                            <div className="booking-details">
                              <div><strong>Destination:</strong> {booking.destination}</div>
                              <div><strong>Dates:</strong> {formatDate(booking.scheduled_pickup)} - {formatDate(booking.scheduled_return)}</div>
                            </div>
                          </div>
                        ))}
                      {vehicleBookings.filter(b => b.status === 'scheduled' && new Date(b.scheduled_pickup) > new Date()).length > 3 && (
                        <p className="text-muted" style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                          Showing 3 of {vehicleBookings.filter(b => b.status === 'scheduled' && new Date(b.scheduled_pickup) > new Date()).length} bookings
                        </p>
                      )}
                    </div>
                  )}

                  {/* Completed Bookings (Last 3) */}
                  {vehicleBookings.filter(b => b.status === 'completed').length > 0 && (
                    <div className="booking-section">
                      <h3>Recent Completed</h3>
                      {vehicleBookings
                        .filter(b => b.status === 'completed')
                        .slice(0, 3)
                        .map(booking => (
                          <div key={booking.id} className="booking-card">
                            <div className="booking-header">
                              <strong>{booking.customer?.name || 'N/A'}</strong>
                              <span className={`badge badge-${booking.status}`}>{booking.status}</span>
                            </div>
                            <div className="booking-details">
                              <div><strong>Destination:</strong> {booking.destination}</div>
                              <div><strong>Dates:</strong> {formatDate(booking.scheduled_pickup)} - {formatDate(booking.scheduled_return)}</div>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VehicleList;
