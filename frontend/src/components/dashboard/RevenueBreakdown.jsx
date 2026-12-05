import { useState, useEffect } from 'react';
import { FiTrendingUp, FiTrendingDown, FiMinus } from 'react-icons/fi';
import api from '../../services/api';
import { formatCurrency, formatPercentage, getTrendDirection } from '../../utils/formatters';
import SkeletonRevenue from '../common/SkeletonRevenue';

function RevenueBreakdown() {
  const [revenueData, setRevenueData] = useState({
    today: { total: 0, comparison: 0 },
    week: { total: 0 },
    month: { total: 0, comparison: 0 },
    year: { total: 0 },
    breakdown: {
      rental_fee: 0,
      reservation_fee: 0,
      carwash_fee: 0,
      additional_charges: 0,
      discount: 0,
    },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAllRevenue();
  }, []);

  const fetchAllRevenue = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch data for different periods
      const [todayRes, weekRes, monthRes, yearRes] = await Promise.all([
        api.get('/dashboard/revenue?period=1'),
        api.get('/dashboard/revenue?period=7'),
        api.get('/dashboard/revenue?period=30'),
        api.get('/dashboard/revenue?period=365'),
      ]);

      setRevenueData({
        today: {
          total: todayRes.data.current_period.total,
          comparison: todayRes.data.comparison_percentage,
        },
        week: {
          total: weekRes.data.current_period.total,
        },
        month: {
          total: monthRes.data.current_period.total,
          comparison: monthRes.data.comparison_percentage,
        },
        year: {
          total: yearRes.data.current_period.total,
        },
        breakdown: monthRes.data.current_period.breakdown, // Use month breakdown
      });
    } catch (err) {
      console.error('Error fetching revenue breakdown:', err);
      setError('Failed to load revenue data');
    } finally {
      setLoading(false);
    }
  };

  const TrendIndicator = ({ percentage }) => {
    const trend = getTrendDirection(percentage);
    
    if (trend === 'up') {
      return (
        <span className="trend trend-up">
          <FiTrendingUp /> {formatPercentage(percentage)}
        </span>
      );
    }
    if (trend === 'down') {
      return (
        <span className="trend trend-down">
          <FiTrendingDown /> {formatPercentage(percentage)}
        </span>
      );
    }
    return (
      <span className="trend trend-neutral">
        <FiMinus /> {formatPercentage(percentage)}
      </span>
    );
  };

  if (loading) {
    return <SkeletonRevenue />;
  }

  if (error) {
    return (
      <div className="revenue-breakdown">
        <h3>Revenue Overview</h3>
        <div className="error">
          {error}
          <button onClick={fetchAllRevenue} className="btn btn-sm btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { today, week, month, year, breakdown } = revenueData;
  const grossTotal = breakdown.rental_fee + breakdown.reservation_fee + 
                     breakdown.carwash_fee + breakdown.additional_charges;
  const netTotal = grossTotal - breakdown.discount;

  // Calculate percentages
  const getPercentage = (amount) => {
    if (grossTotal === 0) return 0;
    return ((amount / grossTotal) * 100).toFixed(1);
  };

  return (
    <div className="revenue-breakdown">
      <h3>Revenue Overview</h3>
      
      {/* Summary Cards */}
      <div className="revenue-summary-cards">
        <div className="summary-card">
          <div className="card-label">Today</div>
          <div className="card-value">{formatCurrency(today.total)}</div>
          {today.comparison !== 0 && (
            <div className="card-trend">
              <TrendIndicator percentage={today.comparison} />
              <span className="trend-label">vs yesterday</span>
            </div>
          )}
        </div>

        <div className="summary-card">
          <div className="card-label">This Week</div>
          <div className="card-value">{formatCurrency(week.total)}</div>
        </div>

        <div className="summary-card">
          <div className="card-label">This Month</div>
          <div className="card-value">{formatCurrency(month.total)}</div>
          {month.comparison !== 0 && (
            <div className="card-trend">
              <TrendIndicator percentage={month.comparison} />
              <span className="trend-label">vs last month</span>
            </div>
          )}
        </div>

        <div className="summary-card">
          <div className="card-label">This Year</div>
          <div className="card-value">{formatCurrency(year.total)}</div>
        </div>
      </div>

      {/* Detailed Breakdown */}
      <div className="revenue-details">
        <h4>Revenue Breakdown (This Month)</h4>
        <table className="breakdown-table">
          <tbody>
            <tr>
              <td>Rental Fees</td>
              <td className="amount">{formatCurrency(breakdown.rental_fee)}</td>
              <td className="percentage">{getPercentage(breakdown.rental_fee)}%</td>
            </tr>
            {/* Commission and Regular breakdown */}
            <tr style={{ background: '#f0f9ff' }}>
              <td style={{ paddingLeft: '2rem', fontSize: '0.9em', color: '#059669' }}>
                Commission (Consignee)
              </td>
              <td className="amount" style={{ color: '#059669' }}>
                {formatCurrency(breakdown.commission || 0)}
              </td>
              <td className="percentage" style={{ color: '#059669' }}>
                {getPercentage(breakdown.commission || 0)}%
              </td>
            </tr>
            <tr style={{ background: '#f0f9ff' }}>
              <td style={{ paddingLeft: '2rem', fontSize: '0.9em', color: '#1e40af' }}>
                Regular (Owned Vehicles)
              </td>
              <td className="amount" style={{ color: '#1e40af' }}>
                {formatCurrency(breakdown.rental_fee - (breakdown.commission || 0))}
              </td>
              <td className="percentage" style={{ color: '#1e40af' }}>
                {getPercentage(breakdown.rental_fee - (breakdown.commission || 0))}%
              </td>
            </tr>
            <tr>
              <td>Reservation Fees</td>
              <td className="amount">{formatCurrency(breakdown.reservation_fee)}</td>
              <td className="percentage">{getPercentage(breakdown.reservation_fee)}%</td>
            </tr>
            <tr>
              <td>Carwash Fees</td>
              <td className="amount">{formatCurrency(breakdown.carwash_fee)}</td>
              <td className="percentage">{getPercentage(breakdown.carwash_fee)}%</td>
            </tr>
            <tr>
              <td>Additional Charges</td>
              <td className="amount">{formatCurrency(breakdown.additional_charges)}</td>
              <td className="percentage">{getPercentage(breakdown.additional_charges)}%</td>
            </tr>
            <tr className="subtotal-row">
              <td><strong>Gross Total</strong></td>
              <td className="amount"><strong>{formatCurrency(grossTotal)}</strong></td>
              <td className="percentage">100%</td>
            </tr>
            <tr className="discount-row">
              <td>Discounts Given</td>
              <td className="amount negative">-{formatCurrency(breakdown.discount)}</td>
              <td className="percentage"></td>
            </tr>
            <tr className="total-row">
              <td><strong>Net Revenue</strong></td>
              <td className="amount"><strong>{formatCurrency(netTotal)}</strong></td>
              <td className="percentage"></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default RevenueBreakdown;
