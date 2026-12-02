import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import SkeletonForm from '../../components/common/SkeletonForm';

function BookingForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const [formData, setFormData] = useState({
    // Customer fields
    customer_name: '',
    customer_contact: '',
    customer_email: '',
    
    // Booking fields
    vehicle_id: '',
    destination: '',
    scheduled_pickup: '',
    scheduled_return: '',
    rental_fee: '',
    reservation_fee: '',
    carwash_fee: '',
    discount: '',
    additional_charges: '',
    status: 'scheduled',
    notes: '',
  });

  const [vehicles, setVehicles] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Helper functions for thousand separator formatting
  const formatNumber = (num) => {
    if (!num && num !== 0) return '';
    const numStr = num.toString().replace(/,/g, '');
    return parseInt(numStr).toLocaleString('en-US');
  };

  const parseNumber = (str) => {
    if (!str) return '0';
    return str.toString().replace(/,/g, '');
  };

  useEffect(() => {
    fetchVehicles();
    if (isEditMode) {
      fetchBooking();
    }
  }, [id]);

  const fetchVehicles = async () => {
    try {
      const response = await api.get('/vehicles');
      // Handle both paginated and non-paginated responses
      const vehiclesData = response.data.data || response.data;
      if (!isEditMode) {
        setVehicles(vehiclesData.filter(v => v.status === 'available'));
      } else {
        setVehicles(vehiclesData);
      }
    } catch (error) {
      console.error('Failed to load vehicles:', error);
    }
  };

  const fetchBooking = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/bookings/${id}`);
      const booking = response.data;

      const formatDateForInput = (dateString) => {
        const date = new Date(dateString);
        // Format to local datetime-local input format (YYYY-MM-DDTHH:mm)
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
      };

      setFormData({
        customer_name: booking.customer?.name || '',
        customer_contact: booking.customer?.contact_number || '',
        customer_email: booking.customer?.email || '',
        vehicle_id: booking.vehicle_id || '',
        destination: booking.destination || '',
        scheduled_pickup: formatDateForInput(booking.scheduled_pickup),
        scheduled_return: formatDateForInput(booking.scheduled_return),
        rental_fee: booking.rental_fee ? String(Math.round(booking.rental_fee)) : '',
        reservation_fee: booking.reservation_fee ? String(Math.round(booking.reservation_fee)) : '',
        carwash_fee: booking.carwash_fee ? String(Math.round(booking.carwash_fee)) : '',
        discount: booking.discount ? String(Math.round(booking.discount)) : '',
        additional_charges: booking.additional_charges ? String(Math.round(booking.additional_charges)) : '',
        status: booking.status || 'scheduled',
        notes: booking.notes || '',
      });
    } catch (error) {
      alert('Failed to load booking: ' + (error.response?.data?.message || error.message));
      navigate('/bookings');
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

  const calculateTotal = () => {
    const fee = parseFloat(parseNumber(formData.rental_fee)) || 0;
    const reservation = parseFloat(parseNumber(formData.reservation_fee)) || 0;
    const carwash = parseFloat(parseNumber(formData.carwash_fee)) || 0;
    const discount = parseFloat(parseNumber(formData.discount)) || 0;
    const additional = parseFloat(parseNumber(formData.additional_charges)) || 0;
    return fee + reservation + carwash - discount + additional;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});

    try {
      let customerId;
      
      if (isEditMode) {
        // For edit mode, get existing customer and update their info
        const bookingResponse = await api.get(`/bookings/${id}`);
        customerId = bookingResponse.data.customer_id;
        
        // Update customer information
        const customerData = {
          name: formData.customer_name,
          contact_number: formData.customer_contact,
          email: formData.customer_email || null,
        };
        await api.put(`/customers/${customerId}`, customerData);
      } else {
        // For new booking, create customer first
        const customerData = {
          name: formData.customer_name,
          contact_number: formData.customer_contact,
          email: formData.customer_email || null,
        };
        
        const customerResponse = await api.post('/customers', customerData);
        customerId = customerResponse.data.id;
      }

      // Then create/update booking
      const bookingData = {
        customer_id: customerId,
        vehicle_id: formData.vehicle_id,
        destination: formData.destination,
        scheduled_pickup: formData.scheduled_pickup,
        scheduled_return: formData.scheduled_return,
        rental_fee: parseNumber(formData.rental_fee),
        reservation_fee: parseNumber(formData.reservation_fee),
        carwash_fee: parseNumber(formData.carwash_fee),
        discount: parseNumber(formData.discount),
        additional_charges: parseNumber(formData.additional_charges),
        status: formData.status,
        notes: formData.notes,
      };

      if (isEditMode) {
        await api.put(`/bookings/${id}`, bookingData);
      } else {
        await api.post('/bookings', bookingData);
      }
      
      navigate('/bookings');
    } catch (error) {
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else {
        alert('Failed to save booking: ' + (error.response?.data?.message || error.message));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="booking-form">
        <div className="page-header">
          <h1>Loading...</h1>
          <Link to="/bookings" className="btn btn-secondary">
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
        <h1>{isEditMode ? 'Edit Booking' : 'New Booking'}</h1>
        <Link to="/bookings" className="btn btn-secondary">
          Back to List
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="form">
        {/* Customer Information Section */}
        <div style={{ 
          background: '#f8f9fa', 
          padding: '1.5rem', 
          borderRadius: '8px', 
          marginBottom: '2rem' 
        }}>
          <h3 style={{ marginBottom: '1rem', color: '#667eea' }}>Customer Information</h3>
          
          <div className="form-group">
            <label htmlFor="customer_name">Customer Name *</label>
            <input
              type="text"
              id="customer_name"
              name="customer_name"
              value={formData.customer_name}
              onChange={handleChange}
              className={errors.name ? 'error' : ''}
              placeholder="e.g., Juan dela Cruz"
              required
            />
            {errors.name && <span className="error-message">{errors.name[0]}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="customer_contact">Contact Number (Optional)</label>
              <input
                type="text"
                id="customer_contact"
                name="customer_contact"
                value={formData.customer_contact}
                onChange={handleChange}
                className={errors.contact_number ? 'error' : ''}
                placeholder="e.g., 0917-123-4567"
              />
              {errors.contact_number && <span className="error-message">{errors.contact_number[0]}</span>}
            </div>

            <div className="form-group" style={{ display: 'none' }}>
              <label htmlFor="customer_email">Email (Optional)</label>
              <input
                type="email"
                id="customer_email"
                name="customer_email"
                value={formData.customer_email}
                onChange={handleChange}
                className={errors.email ? 'error' : ''}
                placeholder="e.g., juan@example.com"
              />
              {errors.email && <span className="error-message">{errors.email[0]}</span>}
            </div>
          </div>
        </div>

        {/* Booking Details Section */}
        <div style={{ 
          background: '#f8f9fa', 
          padding: '1.5rem', 
          borderRadius: '8px', 
          marginBottom: '2rem' 
        }}>
          <h3 style={{ marginBottom: '1rem', color: '#667eea' }}>Booking Details</h3>

          <div className="form-group">
            <label htmlFor="vehicle_id">Vehicle *</label>
            <select
              id="vehicle_id"
              name="vehicle_id"
              value={formData.vehicle_id}
              onChange={handleChange}
              className={errors.vehicle_id ? 'error' : ''}
              required
            >
              <option value="">Select Vehicle</option>
              {vehicles.map(vehicle => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.name} - {vehicle.plate_number}
                </option>
              ))}
            </select>
            {errors.vehicle_id && <span className="error-message">{errors.vehicle_id[0]}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="destination">Destination *</label>
            <input
              type="text"
              id="destination"
              name="destination"
              value={formData.destination}
              onChange={handleChange}
              className={errors.destination ? 'error' : ''}
              placeholder="e.g., Baguio City"
              required
            />
            {errors.destination && <span className="error-message">{errors.destination[0]}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="scheduled_pickup">Scheduled Pickup *</label>
              <input
                type="datetime-local"
                id="scheduled_pickup"
                name="scheduled_pickup"
                value={formData.scheduled_pickup}
                onChange={handleChange}
                className={errors.scheduled_pickup ? 'error' : ''}
                required
              />
              {errors.scheduled_pickup && <span className="error-message">{errors.scheduled_pickup[0]}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="scheduled_return">Scheduled Return *</label>
              <input
                type="datetime-local"
                id="scheduled_return"
                name="scheduled_return"
                value={formData.scheduled_return}
                onChange={handleChange}
                className={errors.scheduled_return ? 'error' : ''}
                required
              />
              {errors.scheduled_return && <span className="error-message">{errors.scheduled_return[0]}</span>}
            </div>
          </div>
        </div>

        {/* Payment Section */}
        <div style={{ 
          background: '#f8f9fa', 
          padding: '1.5rem', 
          borderRadius: '8px', 
          marginBottom: '2rem' 
        }}>
          <h3 style={{ marginBottom: '1rem', color: '#667eea' }}>Payment Details</h3>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="rental_fee">Rental Fee (₱) *</label>
              <input
                type="number"
                id="rental_fee"
                name="rental_fee"
                value={formData.rental_fee}
                onChange={handleChange}
                className={errors.rental_fee ? 'error' : ''}
                placeholder="0"
                step="1"
                min="0"
                required
              />
              {errors.rental_fee && <span className="error-message">{errors.rental_fee[0]}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="reservation_fee">Reservation Fee (₱) (Optional)</label>
              <input
                type="number"
                id="reservation_fee"
                name="reservation_fee"
                value={formData.reservation_fee}
                onChange={handleChange}
                className={errors.reservation_fee ? 'error' : ''}
                placeholder="0"
                step="1"
                min="0"
              />
              {errors.reservation_fee && <span className="error-message">{errors.reservation_fee[0]}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="carwash_fee">Carwash Fee (₱) (Optional)</label>
              <input
                type="number"
                id="carwash_fee"
                name="carwash_fee"
                value={formData.carwash_fee}
                onChange={handleChange}
                className={errors.carwash_fee ? 'error' : ''}
                placeholder="0"
                step="1"
                min="0"
              />
              {errors.carwash_fee && <span className="error-message">{errors.carwash_fee[0]}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="discount">Discount (₱) (Optional)</label>
              <input
                type="number"
                id="discount"
                name="discount"
                value={formData.discount}
                onChange={handleChange}
                className={errors.discount ? 'error' : ''}
                placeholder="0"
                step="1"
                min="0"
              />
              {errors.discount && <span className="error-message">{errors.discount[0]}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="additional_charges">Additional Charges (₱) (Optional)</label>
              <input
                type="number"
                id="additional_charges"
                name="additional_charges"
                value={formData.additional_charges}
                onChange={handleChange}
                className={errors.additional_charges ? 'error' : ''}
                placeholder="0"
                step="1"
                min="0"
              />
              {errors.additional_charges && <span className="error-message">{errors.additional_charges[0]}</span>}
            </div>
          </div>

          <div className="total-display">
            <strong>Total Amount: ₱{formatNumber(calculateTotal())}</strong>
          </div>
        </div>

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
            <option value="scheduled">Scheduled</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          {errors.status && <span className="error-message">{errors.status[0]}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="notes">Notes (Optional)</label>
          <textarea
            id="notes"
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            className={errors.notes ? 'error' : ''}
            placeholder="Additional notes about the booking..."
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
            {submitting ? 'Saving...' : (isEditMode ? 'Update Booking' : 'Create Booking')}
          </button>
          <Link to="/bookings" className="btn btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

export default BookingForm;
