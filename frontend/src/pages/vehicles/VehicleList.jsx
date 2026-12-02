import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import SkeletonTable from '../../components/common/SkeletonTable';

function VehicleList() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const response = await api.get('/vehicles');
      // Handle both paginated and non-paginated responses
      setVehicles(response.data.data || response.data);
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
    </div>
  );
}

export default VehicleList;
