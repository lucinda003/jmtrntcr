import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

function Dashboard() {
  const [stats, setStats] = useState({
    totalVehicles: 0,
    availableVehicles: 0,
    totalCustomers: 0,
    activeBookings: 0,
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const vehiclesRes = await api.get('/vehicles');
      // Handle both paginated and non-paginated responses
      const vehicles = vehiclesRes.data.data || vehiclesRes.data;
      
      const customersRes = await api.get('/customers');
      const customers = customersRes.data.data || customersRes.data;
      
      const bookingsRes = await api.get('/bookings');
      const bookings = bookingsRes.data.data || bookingsRes.data;

      setStats({
        totalVehicles: vehicles.length,
        availableVehicles: vehicles.filter(v => v.status === 'available').length,
        totalCustomers: customers.length,
        activeBookings: bookings.filter(b => b.status === 'scheduled' || b.status === 'ongoing').length,
      });

      setRecentBookings(bookings.slice(0, 5));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Vehicles</h3>
          <p className="stat-number">{stats.totalVehicles}</p>
          <Link to="/vehicles">View all</Link>
        </div>
        <div className="stat-card">
          <h3>Available Vehicles</h3>
          <p className="stat-number">{stats.availableVehicles}</p>
          <Link to="/vehicles">Manage</Link>
        </div>
        <div className="stat-card">
          <h3>Total Customers</h3>
          <p className="stat-number">{stats.totalCustomers}</p>
        </div>
        <div className="stat-card">
          <h3>Active Bookings</h3>
          <p className="stat-number">{stats.activeBookings}</p>
          <Link to="/bookings">View all</Link>
        </div>
      </div>

      <div className="recent-section">
        <div className="section-header">
          <h2>Recent Bookings</h2>
          <Link to="/bookings" className="btn btn-primary">View All</Link>
        </div>
        {recentBookings.length === 0 ? (
          <p>No recent bookings.</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Vehicle</th>
                  <th>Destination</th>
                  <th>Pickup Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.customer?.name || 'N/A'}</td>
                    <td>{booking.vehicle?.name || 'N/A'}</td>
                    <td>{booking.destination}</td>
                    <td>{new Date(booking.scheduled_pickup).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge badge-${booking.status}`}>
                        {booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="quick-actions">
        <h2>Quick Actions</h2>
        <div className="actions-grid">
          <Link to="/bookings/create" className="action-card">
            <h3>+ New Booking</h3>
            <p>Create a new booking</p>
          </Link>
          <Link to="/vehicles/create" className="action-card">
            <h3>+ Add Vehicle</h3>
            <p>Add a new vehicle to fleet</p>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
