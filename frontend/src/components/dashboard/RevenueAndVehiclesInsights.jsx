import { useState } from 'react';
import RevenueChart from './RevenueChart';
import TopVehicleIncome from './TopVehicleIncome';

function RevenueAndVehiclesInsights() {
  const [activeTab, setActiveTab] = useState('revenue'); // 'revenue' or 'vehicles'

  return (
    <div className="insights-container">
      <div className="insights-tabs">
        <button
          className={`tab-button ${activeTab === 'revenue' ? 'active' : ''}`}
          onClick={() => setActiveTab('revenue')}
        >
          Revenue Trend
        </button>
        <button
          className={`tab-button ${activeTab === 'vehicles' ? 'active' : ''}`}
          onClick={() => setActiveTab('vehicles')}
        >
          Top Vehicles
        </button>
      </div>

      <div className="insights-content">
        {activeTab === 'revenue' && <RevenueChart />}
        {activeTab === 'vehicles' && <TopVehicleIncome />}
      </div>
    </div>
  );
}

export default RevenueAndVehiclesInsights;
