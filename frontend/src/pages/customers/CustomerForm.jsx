import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import SkeletonForm from '../../components/common/SkeletonForm';

function CustomerForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const [formData, setFormData] = useState({
    name: '',
    contact_number: '',
    email: '',
    notes: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isEditMode) {
      fetchCustomer();
    }
  }, [id]);

  const fetchCustomer = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/customers/${id}`);
      setFormData(response.data);
    } catch (error) {
      alert('Failed to load customer: ' + (error.response?.data?.message || error.message));
      navigate('/customers');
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
        await api.put(`/customers/${id}`, formData);
      } else {
        await api.post('/customers', formData);
      }
      navigate('/customers');
    } catch (error) {
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else {
        alert('Failed to save customer: ' + (error.response?.data?.message || error.message));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="customer-form">
        <div className="page-header">
          <h1>Loading...</h1>
          <Link to="/customers" className="btn btn-secondary">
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
        <h1>{isEditMode ? 'Edit Customer' : 'New Customer'}</h1>
        <Link to="/customers" className="btn btn-secondary">
          Back to List
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="form">
        <div className="form-group">
          <label htmlFor="name">Customer Name *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={errors.name ? 'error' : ''}
            placeholder="e.g., Juan dela Cruz"
            required
          />
          {errors.name && <span className="error-message">{errors.name[0]}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="contact_number">Contact Number</label>
            <input
              type="text"
              id="contact_number"
              name="contact_number"
              value={formData.contact_number}
              onChange={handleChange}
              className={errors.contact_number ? 'error' : ''}
              placeholder="e.g., 0917-123-4567"
            />
            {errors.contact_number && <span className="error-message">{errors.contact_number[0]}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={errors.email ? 'error' : ''}
              placeholder="e.g., juan@example.com"
            />
            {errors.email && <span className="error-message">{errors.email[0]}</span>}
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
            placeholder="Additional notes about the customer..."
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
            {submitting ? 'Saving...' : (isEditMode ? 'Update Customer' : 'Create Customer')}
          </button>
          <Link to="/customers" className="btn btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

export default CustomerForm;
