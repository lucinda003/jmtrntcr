import { useState, useEffect } from 'react';
import { FiTruck, FiTrendingUp, FiCalendar } from 'react-icons/fi';
import api from '../../services/api';
import { formatCurrency } from '../../utils/formatters';
import SkeletonChart from '../common/SkeletonChart';

function TopVehicleIncome() {
  const [period, setPeriod] = useState(30); // 7, 30, or 365 days
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTopVehicles();
  }, [period]);

  const fetchTopVehicles = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/dashboard/top-vehicles?period=${period}`);
      setVehicles(response.data);
    } catch (err) {
      console.error('Error fetching top vehicles:', err);
      setError('Failed to load vehicle income data');
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
  };

  const getMedalEmoji = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  if (loading) {
    return <SkeletonChart />;
  }

  if (error) {
    return (
      <div className="top-vehicles">
        <div className="chart-header">
          <h3>Top Vehicles by Income</h3>
        </div>
        <div className="error">
          {error}
          <button onClick={fetchTopVehicles} className="btn btn-sm btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="top-vehicles">
      <div className="chart-header">
        <h3>Top Vehicles by Income</h3>
        <div className="period-toggle">
          <button
            className={period === 7 ? 'active' : ''}
            onClick={() => handlePeriodChange(7)}
          >
            7 Days
          </button>
          <button
            className={period === 30 ? 'active' : ''}
            onClick={() => handlePeriodChange(30)}
          >
            30 Days
          </button>
          <button
            className={period === 365 ? 'active' : ''}
            onClick={() => handlePeriodChange(365)}
          >
            All Time
          </button>
        </div>
      </div>

      <div className="top-vehicles-list">
        {vehicles.length === 0 ? (
          <div className="empty-state">
            <p>No completed bookings in this period.</p>
          </div>
        ) : (
          vehicles.map((vehicle, index) => (
            <div key={vehicle.vehicle_id} className="vehicle-income-card">
              <div className="rank-badge">
                {getMedalEmoji(index + 1)}
              </div>
              
              <div className="vehicle-info">
                <div className="vehicle-name">
                  <FiTruck className="vehicle-icon" />
                  <strong>{vehicle.vehicle_name}</strong>
                </div>
                <div className="vehicle-stats">
                  <span className="stat-item">
                    <FiCalendar size={14} />
                    {vehicle.total_bookings} booking{vehicle.total_bookings !== 1 ? 's' : ''}
                  </span>
                  {vehicle.commission_income > 0 && (
                    <span className="stat-item commission-label">
                      Commission: {formatCurrency(vehicle.commission_income)}
                    </span>
                  )}
                </div>
              </div>
              
              <div className="vehicle-income">
                <div className="income-amount">
                  {formatCurrency(vehicle.total_income)}
                </div>
                {vehicle.average_per_booking && (
                  <div className="income-average">
                    Avg: {formatCurrency(vehicle.average_per_booking)}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default TopVehicleIncome;
