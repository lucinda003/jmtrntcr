import { useState, useEffect } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import api from '../../services/api';
import { formatCurrency } from '../../utils/formatters';
import SkeletonChart from '../common/SkeletonChart';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

function RevenueChart() {
  const [period, setPeriod] = useState(7); // 7, 30, or 365 days
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchRevenueData();
  }, [period]);

  const fetchRevenueData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/dashboard/revenue?period=${period}`);
      
      const data = response.data;
      const chartLabels = data.current_period.chart_data.labels;
      const chartValues = data.current_period.chart_data.values;
      
      setChartData({
        labels: chartLabels,
        datasets: [
          {
            label: 'Revenue',
            data: chartValues,
            borderColor: '#6b7280',
            backgroundColor: 'rgba(107, 114, 128, 0.1)',
            tension: 0.4,
            fill: true,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: '#6b7280',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
          },
        ],
      });
    } catch (err) {
      console.error('Error fetching revenue data:', err);
      setError('Failed to load revenue data');
    } finally {
      setLoading(false);
    }
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        padding: 12,
        titleColor: '#fff',
        bodyColor: '#fff',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderWidth: 1,
        displayColors: false,
        callbacks: {
          label: function(context) {
            return formatCurrency(context.parsed.y);
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function(value) {
            if (value >= 1000) {
              return '₱' + (value / 1000) + 'k';
            }
            return formatCurrency(value);
          },
        },
        grid: {
          color: 'rgba(0, 0, 0, 0.05)',
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          maxRotation: 45,
          minRotation: 0,
        },
      },
    },
    interaction: {
      mode: 'index',
      intersect: false,
    },
  };

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
  };

  if (loading) {
    return <SkeletonChart />;
  }

  if (error) {
    return (
      <div className="revenue-chart">
        <div className="chart-header">
          <h3>Revenue Trend</h3>
        </div>
        <div className="chart-container">
          <div className="error">
            {error}
            <button onClick={fetchRevenueData} className="btn btn-sm btn-primary">
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="revenue-chart">
      <div className="chart-header">
        <h3>Revenue Trend</h3>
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
            12 Months
          </button>
        </div>
      </div>
      <div className="chart-container">
        {chartData && <Line data={chartData} options={chartOptions} />}
      </div>
    </div>
  );
}

export default RevenueChart;
