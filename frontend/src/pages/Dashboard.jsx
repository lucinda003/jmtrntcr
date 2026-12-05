import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import RevenueBreakdown from '../components/dashboard/RevenueBreakdown';
import RevenueAndVehiclesInsights from '../components/dashboard/RevenueAndVehiclesInsights';
import StatsGrid from '../components/dashboard/StatsGrid';
import SkeletonTable from '../components/common/SkeletonTable';

function Dashboard() {
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState('stats'); // 'stats', 'overview', or 'trend'
  const [activeBottomView, setActiveBottomView] = useState('actions'); // 'bookings' or 'actions'

  useEffect(() => {
    fetchRecentBookings();
  }, []);

  const fetchRecentBookings = async () => {
    try {
      setLoading(true);
      const bookingsRes = await api.get('/bookings');
      const bookings = bookingsRes.data.data || bookingsRes.data;
      setRecentBookings(bookings.slice(0, 5));
    } catch (error) {
      console.error('Error fetching recent bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>

      {/* View Toggle Switch - 3 Options */}
      <div className="dashboard-toggle">
        <button
          className={`toggle-btn ${activeView === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveView('stats')}
        >
          Dashboard Stats
        </button>
        <button
          className={`toggle-btn ${activeView === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveView('overview')}
        >
          Revenue Overview
        </button>
        <button
          className={`toggle-btn ${activeView === 'trend' ? 'active' : ''}`}
          onClick={() => setActiveView('trend')}
        >
          Insights
        </button>
      </div>

      {/* Conditional Content Based on Active View */}
      {activeView === 'stats' && (
        <>
          {/* Enhanced Stats Grid - 8 cards */}
          <StatsGrid />
        </>
      )}

      {activeView === 'overview' && (
        <>
          {/* Revenue Overview - Breakdown */}
          <div className="revenue-trend-view">
            <div className="dashboard-section revenue-section">
              <RevenueBreakdown />
            </div>
          </div>
        </>
      )}

      {activeView === 'trend' && (
        <>
          {/* Revenue & Vehicle Insights - Tabbed */}
          <div className="revenue-trend-view">
            <div className="dashboard-section">
              <RevenueAndVehiclesInsights />
            </div>
          </div>
        </>
      )}

      {/* Bottom Section Toggle Switch */}
      <div className="dashboard-toggle" style={{ marginTop: '2rem' }}>
        <button
          className={`toggle-btn ${activeBottomView === 'actions' ? 'active' : ''}`}
          onClick={() => setActiveBottomView('actions')}
        >
          Quick Actions
        </button>
        <button
          className={`toggle-btn ${activeBottomView === 'bookings' ? 'active' : ''}`}
          onClick={() => setActiveBottomView('bookings')}
        >
          Recent Bookings
        </button>
      </div>

      {/* Conditional Bottom Content */}
      {activeBottomView === 'actions' && (
        <>
          {/* Quick Actions */}
          <div className="dashboard-section quick-actions">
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
        </>
      )}

      {activeBottomView === 'bookings' && (
        <>
          {/* Recent Bookings Section */}
          <div className="dashboard-section recent-section">
            <div className="section-header">
              <h2>Recent Bookings</h2>
              <Link to="/bookings" className="btn btn-primary">View All</Link>
            </div>
            {loading ? (
              <SkeletonTable rows={5} />
            ) : recentBookings.length === 0 ? (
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
        </>
      )}
    </div>
  );
}

export default Dashboard;
