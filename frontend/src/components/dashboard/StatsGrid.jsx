import { useState, useEffect } from 'react';
import { 
  FiTruck, 
  FiCheckCircle, 
  FiTool, 
  FiCalendar, 
  FiDollarSign, 
  FiTrendingUp, 
  FiUsers, 
  FiCheck 
} from 'react-icons/fi';
import StatCard from './StatCard';
import SkeletonCard from '../common/SkeletonCard';
import api from '../../services/api';
import { formatCurrency } from '../../utils/formatters';

function StatsGrid() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/dashboard/stats');
      setStats(response.data);
    } catch (err) {
      console.error('Error fetching stats:', err);
      setError('Failed to load statistics');
    } finally {
      setLoading(false);
    }
  };

  const handleGoalClick = () => {
    setEditingGoal(true);
    setGoalInput(stats?.revenue?.monthly_goal || '100000');
  };

  const handleSaveGoal = async () => {
    const goalValue = parseFloat(goalInput);
    
    if (isNaN(goalValue) || goalValue <= 0) {
      alert('Please enter a valid goal amount');
      return;
    }

    try {
      setSavingGoal(true);
      await api.post('/dashboard/goal', { monthly_goal: goalValue });
      await fetchStats(); // Refresh stats to get updated goal progress
      setEditingGoal(false);
    } catch (err) {
      console.error('Error saving goal:', err);
      alert('Failed to save goal. Please try again.');
    } finally {
      setSavingGoal(false);
    }
  };

  const handleCancelGoal = () => {
    setEditingGoal(false);
    setGoalInput('');
  };

  if (loading) {
    return (
      <div className="stats-grid">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (error) {
    return (
      <div className="stats-grid">
        <div className="error">
          {error}
          <button onClick={fetchStats} className="btn btn-sm btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  // Calculate rented vehicles (total - available - maintenance)
  const rentedVehicles = stats.vehicles.total - stats.vehicles.available - stats.vehicles.maintenance;

  const getTrend = (current, previous) => {
    if (!previous || previous === 0) return null;
    const percentage = ((current - previous) / previous * 100).toFixed(1);
    const direction = percentage > 0 ? 'up' : percentage < 0 ? 'down' : 'neutral';
    return {
      direction,
      label: `${percentage > 0 ? '+' : ''}${percentage}% vs last month`
    };
  };

  const todayTrend = stats.revenue.today_vs_yesterday !== 0 ? {
    direction: stats.revenue.today_vs_yesterday > 0 ? 'up' : 'down',
    label: `${stats.revenue.today_vs_yesterday > 0 ? '+' : ''}${stats.revenue.today_vs_yesterday.toFixed(1)}% vs yesterday`
  } : null;

  const monthTrend = stats.revenue.month_vs_last_month !== 0 ? {
    direction: stats.revenue.month_vs_last_month > 0 ? 'up' : 'down',
    label: `${stats.revenue.month_vs_last_month > 0 ? '+' : ''}${stats.revenue.month_vs_last_month.toFixed(1)}% vs last month`
  } : null;

  const completedTrend = getTrend(
    stats.bookings.completed_this_month,
    stats.bookings.completed_last_month
  );

  return (
    <div className="stats-grid">
      {/* Total Vehicles */}
      <StatCard
        title="Total Vehicles"
        value={stats.vehicles.total}
        icon={FiTruck}
        color="blue"
        link="/vehicles"
      />

      {/* Available Vehicles */}
      <StatCard
        title="Available Vehicles"
        value={stats.vehicles.available}
        subtitle={`${stats.vehicles.available_percentage}% of fleet`}
        icon={FiCheckCircle}
        color="green"
        link="/vehicles"
      />

      {/* Rented Vehicles (changed from In Maintenance) */}
      <StatCard
        title="Rented Vehicles"
        value={rentedVehicles}
        subtitle="Currently rented"
        icon={FiTruck}
        color="orange"
        link="/bookings"
      />

      {/* Active Bookings */}
      <StatCard
        title="Active Bookings"
        value={stats.bookings.active_total}
        subtitle={`${stats.bookings.ongoing} ongoing, ${stats.bookings.scheduled} scheduled`}
        icon={FiCalendar}
        color="purple"
        link="/bookings"
      />

      {/* Today's Income (changed from Today's Revenue) */}
      <StatCard
        title="Today's Income"
        value={formatCurrency(stats.revenue.today)}
        icon={FiDollarSign}
        color="teal"
        trend={todayTrend}
      />

      {/* This Month Revenue */}
      <StatCard
        title="This Month"
        value={formatCurrency(stats.revenue.month)}
        subtitle={
          stats.revenue.month_commission > 0 
            ? `Regular: ${formatCurrency(stats.revenue.month_regular)} | Commission: ${formatCurrency(stats.revenue.month_commission)}`
            : null
        }
        icon={FiTrendingUp}
        color="green"
        trend={monthTrend}
        progress={stats.revenue.goal_progress}
        editingGoal={editingGoal}
        goalInput={goalInput}
        onGoalInputChange={setGoalInput}
        onGoalClick={handleGoalClick}
        onSaveGoal={handleSaveGoal}
        onCancelGoal={handleCancelGoal}
        savingGoal={savingGoal}
      />

      {/* Total Customers */}
      <StatCard
        title="Total Customers"
        value={stats.customers.total}
        subtitle={stats.customers.new_this_month > 0 ? `+${stats.customers.new_this_month} new this month` : ''}
        icon={FiUsers}
        color="pink"
        link="/customers"
      />

      {/* Monthly Income (changed from Completed This Month) */}
      <StatCard
        title="Monthly Income"
        value={formatCurrency(stats.revenue.month)}
        subtitle={
          stats.revenue.month_commission > 0
            ? `Regular: ${formatCurrency(stats.revenue.month_regular)} | Commission: ${formatCurrency(stats.revenue.month_commission)}`
            : `${stats.bookings.completed_this_month} bookings completed`
        }
        icon={FiDollarSign}
        color="blue"
        trend={monthTrend}
        link="/bookings"
      />
    </div>
  );
}

export default StatsGrid;
