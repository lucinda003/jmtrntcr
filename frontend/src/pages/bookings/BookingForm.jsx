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
    commission: '',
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
  const [showOptionalFields, setShowOptionalFields] = useState(false);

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
      setVehicles(vehiclesData);
    } catch (error) {
      console.error('Failed to load vehicles:', error);
    }
  };

  const getVehicleDisplayText = (vehicle) => {
    let statusText = '';
    
    if (vehicle.status === 'maintenance') {
      statusText = ' - Maintenance';
    } else if (vehicle.status === 'inactive') {
      statusText = ' - Inactive';
    } else if (vehicle.status === 'rented') {
      statusText = ' - Rented';
    } else if (vehicle.status === 'available') {
      if (vehicle.upcoming_booking) {
        const returnDate = new Date(vehicle.upcoming_booking.return_date);
        const formattedDate = returnDate.toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric',
          year: 'numeric'
        });
        statusText = ` - Available after ${formattedDate}`;
      } else {
        statusText = ' - Available';
      }
    }
    
    return `${vehicle.name} (${vehicle.plate_number})${statusText}`;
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
        commission: booking.commission ? String(Math.round(booking.commission)) : '',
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
    
    // Special handling for vehicle selection - auto-populate pickup/return dates
    if (name === 'vehicle_id' && value) {
      const selectedVehicle = vehicles.find(v => v.id === parseInt(value));
      
      // If vehicle has upcoming booking, set dates after last booking
      if (selectedVehicle?.upcoming_booking?.return_date) {
        const lastBookingReturn = new Date(selectedVehicle.upcoming_booking.return_date);
        
        // Set pickup to 1 day after last booking return at 9 AM
        const pickupDate = new Date(lastBookingReturn);
        pickupDate.setDate(pickupDate.getDate() + 1);
        pickupDate.setHours(9, 0, 0, 0);
        
        // Set return to 3 days after pickup at 5 PM (sample duration)
        const returnDate = new Date(pickupDate);
        returnDate.setDate(returnDate.getDate() + 3);
        returnDate.setHours(17, 0, 0, 0);
        
        const formatDate = (date) => {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          const hours = String(date.getHours()).padStart(2, '0');
          const minutes = String(date.getMinutes()).padStart(2, '0');
          return `${year}-${month}-${day}T${hours}:${minutes}`;
        };
        
        setFormData(prev => ({
          ...prev,
          vehicle_id: value,
          scheduled_pickup: formatDate(pickupDate),
          scheduled_return: formatDate(returnDate)
        }));
        
        // Clear errors
        if (errors.vehicle_id || errors.scheduled_pickup || errors.scheduled_return) {
          setErrors(prev => ({ 
            ...prev, 
            vehicle_id: null,
            scheduled_pickup: null,
            scheduled_return: null 
          }));
        }
        
        return; // Exit early
      }
    }
    
    // Normal handling for other fields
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

  const getMinPickupDate = () => {
    if (!formData.vehicle_id) return new Date().toISOString().slice(0, 16);
    
    const vehicle = vehicles.find(v => v.id === parseInt(formData.vehicle_id));
    if (!vehicle?.upcoming_booking?.return_date) {
      return new Date().toISOString().slice(0, 16);
    }
    
    // Minimum pickup is 1 day after last booking return
    const minDate = new Date(vehicle.upcoming_booking.return_date);
    minDate.setDate(minDate.getDate() + 1);
    minDate.setHours(0, 0, 0, 0);
    
    const year = minDate.getFullYear();
    const month = String(minDate.getMonth() + 1).padStart(2, '0');
    const day = String(minDate.getDate()).padStart(2, '0');
    const hours = String(minDate.getHours()).padStart(2, '0');
    const minutes = String(minDate.getMinutes()).padStart(2, '0');
    
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Prevent double submission
    if (submitting) return;
    
    setSubmitting(true);
    setErrors({});

    try {
      let customerId;
      
      console.log('[BookingForm] Starting submission...', {
        isEditMode,
        customerName: formData.customer_name,
        customerContact: formData.customer_contact,
        isMobile: window.innerWidth <= 768
      });
      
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
        // For new booking, check if customer exists first
        try {
          const findResponse = await api.get('/customers/find', {
            params: {
              name: formData.customer_name,
              contact_number: formData.customer_contact,
            }
          });
          
          if (findResponse.data) {
            // Customer exists, use existing ID
            customerId = findResponse.data.id;
          }
        } catch (findError) {
          // Customer not found or error, will create new below
          console.log('Customer lookup failed or not found, will create new');
        }
        
        // If no customer ID yet, create new customer
        if (!customerId) {
          const customerData = {
            name: formData.customer_name,
            contact_number: formData.customer_contact,
            email: formData.customer_email || null,
          };
          
          const customerResponse = await api.post('/customers', customerData);
          customerId = customerResponse.data.id;
        }
      }

      // Validate customerId before proceeding
      if (!customerId) {
        throw new Error('Failed to create or find customer. Please try again.');
      }
      
      console.log('[BookingForm] Customer ID obtained:', customerId);

      // Then create/update booking
      const bookingData = {
        customer_id: customerId,
        vehicle_id: formData.vehicle_id,
        destination: formData.destination,
        scheduled_pickup: formData.scheduled_pickup,
        scheduled_return: formData.scheduled_return,
        rental_fee: parseNumber(formData.rental_fee),
        commission: formData.commission ? parseNumber(formData.commission) : null,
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
      
      // Show success message and wait 5 seconds before redirect
      const isMobile = window.innerWidth <= 768;
      
      if (isMobile) {
        // Mobile: instant redirect with toast-like message
        navigate('/bookings', { 
          replace: true,
          state: { message: 'Booking saved successfully!' }
        });
      } else {
        // Desktop: show alert with delay
        alert('Booking saved successfully! Redirecting in 5 seconds...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        navigate('/bookings', { replace: true });
      }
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
                <option 
                  key={vehicle.id} 
                  value={vehicle.id}
                  disabled={vehicle.status === 'maintenance' || vehicle.status === 'inactive' || vehicle.status === 'rented'}
                >
                  {getVehicleDisplayText(vehicle)}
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
                min={getMinPickupDate()}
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
                min={formData.scheduled_pickup || undefined}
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

          <div className="form-group">
            <label htmlFor="rental_fee">Rental Fee (₱) *</label>
            <input
              type="number"
              id="rental_fee"
              name="rental_fee"
              value={formData.rental_fee}
              onChange={handleChange}
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-'].includes(e.key)) {
                  e.preventDefault();
                }
              }}
              className={errors.rental_fee ? 'error' : ''}
              placeholder="0"
              step="1"
              min="0"
              required
            />
            {errors.rental_fee && <span className="error-message">{errors.rental_fee[0]}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="commission">
              Commission (₱)
              <small style={{ display: 'block', color: '#6b7280', marginTop: '0.25rem' }}>
                Your share if consignee. Leave empty for owned vehicles.
              </small>
            </label>
            <input
              type="number"
              id="commission"
              name="commission"
              value={formData.commission}
              onChange={handleChange}
              onKeyDown={(e) => {
                // Prevent 'e', 'E', '+', '-' in number input
                if (['e', 'E', '+', '-'].includes(e.key)) {
                  e.preventDefault();
                }
              }}
              className={errors.commission ? 'error' : ''}
              placeholder="Optional"
              step="1"
              min="0"
            />
            {errors.commission && <span className="error-message">{errors.commission[0]}</span>}
          </div>

          {formData.commission && formData.rental_fee && parseNumber(formData.commission) > 0 && (
            <div style={{
              background: '#f0f9ff',
              padding: '1rem',
              borderRadius: '8px',
              marginBottom: '1rem',
              border: '1px solid #bfdbfe'
            }}>
              <strong style={{ color: '#1e40af' }}>Commission Breakdown:</strong>
              <div style={{ marginTop: '0.5rem', fontSize: '0.95rem' }}>
                <div>Total Rental: ₱{formatNumber(formData.rental_fee)}</div>
                <div>Your Commission: ₱{formatNumber(formData.commission)}</div>
                <div>Owner's Share: ₱{formatNumber(parseNumber(formData.rental_fee) - parseNumber(formData.commission))}</div>
              </div>
            </div>
          )}

          {/* Toggle button for optional fields */}
          <button
            type="button"
            onClick={() => setShowOptionalFields(!showOptionalFields)}
            className="btn btn-secondary"
            style={{
              width: '100%',
              marginTop: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem'
            }}
          >
            {showOptionalFields ? '▼ Hide Optional Fees' : '▶ Show Optional Fees (Reservation, Carwash, Discount, etc.)'}
          </button>

          {showOptionalFields && (
            <>
              <div className="form-row" style={{ marginTop: '1rem' }}>
                <div className="form-group">
                  <label htmlFor="reservation_fee">Reservation Fee (₱) (Optional)</label>
                  <input
                    type="number"
                    id="reservation_fee"
                    name="reservation_fee"
                    value={formData.reservation_fee}
                    onChange={handleChange}
                    onKeyDown={(e) => {
                      if (['e', 'E', '+', '-'].includes(e.key)) {
                        e.preventDefault();
                      }
                    }}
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
                    onKeyDown={(e) => {
                      if (['e', 'E', '+', '-'].includes(e.key)) {
                        e.preventDefault();
                      }
                    }}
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
                    onKeyDown={(e) => {
                      if (['e', 'E', '+', '-'].includes(e.key)) {
                        e.preventDefault();
                      }
                    }}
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
                    onKeyDown={(e) => {
                      if (['e', 'E', '+', '-'].includes(e.key)) {
                        e.preventDefault();
                      }
                    }}
                    className={errors.additional_charges ? 'error' : ''}
                    placeholder="0"
                    step="1"
                    min="0"
                  />
                  {errors.additional_charges && <span className="error-message">{errors.additional_charges[0]}</span>}
                </div>
              </div>
            </>
          )}

          <div className="total-display">
            <strong>Total Amount: ₱{formatNumber(calculateTotal())}</strong>
          </div>
        </div>

        {isEditMode && (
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
        )}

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
            style={{
              opacity: submitting ? 0.6 : 1,
              cursor: submitting ? 'not-allowed' : 'pointer'
            }}
          >
            {submitting ? 'Saving...' : (isEditMode ? 'Update Booking' : 'Create Booking')}
          </button>
          <Link 
            to="/bookings" 
            className="btn btn-secondary"
            style={{
              pointerEvents: submitting ? 'none' : 'auto',
              opacity: submitting ? 0.5 : 1
            }}
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

export default BookingForm;
