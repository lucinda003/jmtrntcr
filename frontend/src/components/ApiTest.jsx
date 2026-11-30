import { useState, useEffect } from 'react';
import api from '../services/api';

function ApiTest() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchVehicles = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/vehicles');
      setVehicles(response.data.data || response.data);
      console.log('✅ API call successful:', response.data);
    } catch (err) {
      setError(err.message);
      console.error('❌ API call failed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  return (
    <div style={{ padding: '20px', border: '2px solid #4CAF50', borderRadius: '8px', margin: '20px' }}>
      <h2>🧪 API Service Test</h2>
      <p>Testing centralized API service with /api/vehicles endpoint</p>
      
      <button 
        onClick={fetchVehicles}
        style={{
          padding: '10px 20px',
          backgroundColor: '#4CAF50',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          marginBottom: '15px'
        }}
      >
        🔄 Refresh Data
      </button>

      {loading && <p>⏳ Loading...</p>}
      {error && <p style={{ color: 'red' }}>❌ Error: {error}</p>}
      
      {!loading && !error && vehicles.length > 0 && (
        <div>
          <p style={{ color: 'green' }}>✅ Successfully fetched {vehicles.length} vehicles</p>
          <details>
            <summary style={{ cursor: 'pointer', fontWeight: 'bold' }}>
              View Response Data
            </summary>
            <pre style={{ 
              backgroundColor: '#f4f4f4', 
              padding: '10px', 
              borderRadius: '4px',
              overflow: 'auto',
              maxHeight: '300px'
            }}>
              {JSON.stringify(vehicles.slice(0, 3), null, 2)}
            </pre>
          </details>
        </div>
      )}

      {!loading && !error && vehicles.length === 0 && (
        <p>No vehicles found. Make sure the backend is running and seeded.</p>
      )}

      <div style={{ marginTop: '15px', fontSize: '12px', color: '#666' }}>
        <p>📋 Check browser DevTools → Network tab to see the API request</p>
        <p>🔗 Endpoint: <code>http://127.0.0.1:8000/api/vehicles</code></p>
      </div>
    </div>
  );
}

export default ApiTest;
