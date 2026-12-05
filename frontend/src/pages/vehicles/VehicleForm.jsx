import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import SkeletonForm from '../../components/common/SkeletonForm';

function VehicleForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const [formData, setFormData] = useState({
    name: '',
    plate_number: '',
    status: 'available',
    odometer: '',
    notes: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isEditMode) {
      fetchVehicle();
    }
  }, [id]);

  const fetchVehicle = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/vehicles/${id}`);
      setFormData(response.data);
    } catch (error) {
      alert('Failed to load vehicle: ' + (error.response?.data?.message || error.message));
      navigate('/vehicles');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});

    try {
      if (isEditMode) {
        await api.put(`/vehicles/${id}`, formData);
      } else {
        await api.post('/vehicles', formData);
      }
      navigate('/vehicles');
    } catch (error) {
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else {
        alert('Failed to save vehicle: ' + (error.response?.data?.message || error.message));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="vehicle-form">
        <div className="page-header">
          <h1>Loading...</h1>
          <Link to="/vehicles" className="btn btn-secondary">
            Cancel
          </Link>
        </div>
        <SkeletonForm />
      </div>
    );
  }

  return (
    <div className="form-container">
      <div className="page-header">
        <h1>{isEditMode ? 'Edit Vehicle' : 'New Vehicle'}</h1>
        <Link to="/vehicles" className="btn btn-secondary">
          Back to List
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="form">
        <div className="form-group">
          <label htmlFor="name">Vehicle Name *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={errors.name ? 'error' : ''}
            placeholder="e.g., Toyota Vios 2020"
            required
          />
          {errors.name && <span className="error-message">{errors.name[0]}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="plate_number">Plate Number *</label>
          <input
            type="text"
            id="plate_number"
            name="plate_number"
            value={formData.plate_number}
            onChange={handleChange}
            className={errors.plate_number ? 'error' : ''}
            placeholder="e.g., ABC 1234"
            required
          />
          {errors.plate_number && <span className="error-message">{errors.plate_number[0]}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="status">Status *</label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className={errors.status ? 'error' : ''}
              required
            >
              <option value="available">Available</option>
              <option value="booked">Booked</option>
              <option value="rented">Rented</option>
              <option value="maintenance">Maintenance</option>
              <option value="inactive">Inactive</option>
            </select>
            <small style={{ display: 'block', marginTop: '4px', color: '#6b7280' }}>
              Note: Available, Booked, and Rented statuses are auto-updated based on bookings
            </small>
            {errors.status && <span className="error-message">{errors.status[0]}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="odometer">Odometer (km)</label>
            <input
              type="number"
              id="odometer"
              name="odometer"
              value={formData.odometer}
              onChange={handleChange}
              className={errors.odometer ? 'error' : ''}
              placeholder="0"
              min="0"
            />
            {errors.odometer && <span className="error-message">{errors.odometer[0]}</span>}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="notes">Notes</label>
          <textarea
            id="notes"
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            className={errors.notes ? 'error' : ''}
            placeholder="Additional notes about the vehicle..."
            rows="4"
          />
          {errors.notes && <span className="error-message">{errors.notes[0]}</span>}
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Saving...' : (isEditMode ? 'Update Vehicle' : 'Create Vehicle')}
          </button>
          <Link to="/vehicles" className="btn btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

export default VehicleForm;
