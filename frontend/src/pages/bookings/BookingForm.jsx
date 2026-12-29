import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import SkeletonForm from '../../components/common/SkeletonForm';
import './BookingForm.css';

function BookingForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const [formData, setFormData] = useState({
    customer_name: '',
    customer_contact: '',
    customer_email: '',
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
  const [showOptionalFees, setShowOptionalFees] = useState(false);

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
    
    if (name === 'vehicle_id' && value) {
      const selectedVehicle = vehicles.find(v => v.id === parseInt(value));
      
      if (selectedVehicle?.upcoming_booking?.return_date) {
        const lastBookingReturn = new Date(selectedVehicle.upcoming_booking.return_date);
        
        // Add 30-minute buffer after return time (same day allowed)
        const pickupDate = new Date(lastBookingReturn);
        pickupDate.setMinutes(pickupDate.getMinutes() + 30);
        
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
        
        if (errors.vehicle_id || errors.scheduled_pickup || errors.scheduled_return) {
          setErrors(prev => ({ 
            ...prev, 
            vehicle_id: null,
            scheduled_pickup: null,
            scheduled_return: null 
          }));
        }
        
        return;
      }
    }
    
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
    
    // Add 30-minute buffer after return time (same day allowed)
    const minDate = new Date(vehicle.upcoming_booking.return_date);
    minDate.setMinutes(minDate.getMinutes() + 30);
    
    const year = minDate.getFullYear();
    const month = String(minDate.getMonth() + 1).padStart(2, '0');
    const day = String(minDate.getDate()).padStart(2, '0');
    const hours = String(minDate.getHours()).padStart(2, '0');
    const minutes = String(minDate.getMinutes()).padStart(2, '0');
    
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (submitting) return;
    
    setSubmitting(true);
    setErrors({});

    try {
      let customerId;
      
      if (isEditMode) {
        const bookingResponse = await api.get(`/bookings/${id}`);
        customerId = bookingResponse.data.customer_id;
        
        const customerData = {
          name: formData.customer_name,
          contact_number: formData.customer_contact,
          email: formData.customer_email || null,
        };
        await api.put(`/customers/${customerId}`, customerData);
      } else {
        try {
          const findResponse = await api.get('/customers/find', {
            params: {
              name: formData.customer_name,
              contact_number: formData.customer_contact,
            }
          });
          
          if (findResponse.data) {
            customerId = findResponse.data.id;
          }
        } catch (findError) {
          console.log('Customer not found, will create new');
        }
        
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

      if (!customerId) {
        throw new Error('Failed to create or find customer. Please try again.');
      }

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
      
      const isMobile = window.innerWidth <= 768;
      
      if (isMobile) {
        navigate('/bookings', { 
          replace: true,
          state: { message: 'Booking saved successfully!' }
        });
      } else {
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
    <div className="minimal-booking-container">
      {/* Page Header */}
      <div className="minimal-page-header">
        <div className="minimal-header-content">
          <h1 className="minimal-page-title">{isEditMode ? 'Edit Booking' : 'New Booking'}</h1>
          <p className="minimal-page-subtitle">
            {isEditMode ? 'Update vehicle rental reservation details' : 'Create and manage a new vehicle reservation'}
          </p>
        </div>
        <Link to="/bookings" className="minimal-back-link">
          Back to List
        </Link>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Customer Information */}
        <div className="minimal-form-section">
          <h2 className="minimal-section-title">Customer Information</h2>
          
          <div className="minimal-form-group">
            <label htmlFor="customer_name" className="minimal-label">
              Customer Name<span className="required">*</span>
            </label>
            <input
              type="text"
              id="customer_name"
              name="customer_name"
              value={formData.customer_name}
              onChange={handleChange}
              className={`minimal-input ${errors.name ? 'error' : ''}`}
              placeholder="Enter customer full name"
              required
            />
            {errors.name && <span className="minimal-error">{errors.name[0]}</span>}
          </div>

          <div className="minimal-form-group">
            <label htmlFor="customer_contact" className="minimal-label">
              Contact Number
            </label>
            <input
              type="text"
              id="customer_contact"
              name="customer_contact"
              value={formData.customer_contact}
              onChange={handleChange}
              className={`minimal-input ${errors.contact_number ? 'error' : ''}`}
              placeholder="e.g., 0917-123-4567"
            />
            {errors.contact_number && <span className="minimal-error">{errors.contact_number[0]}</span>}
          </div>
        </div>

        {/* Booking Details */}
        <div className="minimal-form-section">
          <h2 className="minimal-section-title">Booking Details</h2>

          <div className="minimal-form-group">
            <label htmlFor="vehicle_id" className="minimal-label">
              Vehicle<span className="required">*</span>
            </label>
            <select
              id="vehicle_id"
              name="vehicle_id"
              value={formData.vehicle_id}
              onChange={handleChange}
              className={`minimal-select ${errors.vehicle_id ? 'error' : ''}`}
              required
            >
              <option value="">Select a vehicle</option>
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
            {errors.vehicle_id && <span className="minimal-error">{errors.vehicle_id[0]}</span>}
          </div>

          <div className="minimal-form-group">
            <label htmlFor="destination" className="minimal-label">
              Destination<span className="required">*</span>
            </label>
            <input
              type="text"
              id="destination"
              name="destination"
              value={formData.destination}
              onChange={handleChange}
              className={`minimal-input ${errors.destination ? 'error' : ''}`}
              placeholder="e.g., Baguio City, Tagaytay"
              required
            />
            {errors.destination && <span className="minimal-error">{errors.destination[0]}</span>}
          </div>

          <div className="minimal-form-row">
            <div className="minimal-form-group">
              <label htmlFor="scheduled_pickup" className="minimal-label">
                Scheduled Pickup<span className="required">*</span>
              </label>
              <input
                type="datetime-local"
                id="scheduled_pickup"
                name="scheduled_pickup"
                value={formData.scheduled_pickup}
                onChange={handleChange}
                min={getMinPickupDate()}
                className={`minimal-input ${errors.scheduled_pickup ? 'error' : ''}`}
                required
              />
              {errors.scheduled_pickup && <span className="minimal-error">{errors.scheduled_pickup[0]}</span>}
            </div>

            <div className="minimal-form-group">
              <label htmlFor="scheduled_return" className="minimal-label">
                Scheduled Return<span className="required">*</span>
              </label>
              <input
                type="datetime-local"
                id="scheduled_return"
                name="scheduled_return"
                value={formData.scheduled_return}
                onChange={handleChange}
                min={formData.scheduled_pickup || undefined}
                className={`minimal-input ${errors.scheduled_return ? 'error' : ''}`}
                required
              />
              {errors.scheduled_return && <span className="minimal-error">{errors.scheduled_return[0]}</span>}
            </div>
          </div>
        </div>

        {/* Payment Details */}
        <div className="minimal-form-section">
          <h2 className="minimal-section-title">Payment Details</h2>

          <div className="minimal-form-group">
            <label htmlFor="rental_fee" className="minimal-label">
              Rental Fee<span className="required">*</span>
            </label>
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
              className={`minimal-input ${errors.rental_fee ? 'error' : ''}`}
              placeholder="Enter rental fee amount"
              step="1"
              min="0"
              required
            />
            {errors.rental_fee && <span className="minimal-error">{errors.rental_fee[0]}</span>}
          </div>

          <div className="minimal-form-group">
            <label htmlFor="commission" className="minimal-label">
              Commission
              <span className="helper">Your share if consignee. Leave empty for owned vehicles.</span>
            </label>
            <input
              type="number"
              id="commission"
              name="commission"
              value={formData.commission}
              onChange={handleChange}
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-'].includes(e.key)) {
                  e.preventDefault();
                }
              }}
              className={`minimal-input ${errors.commission ? 'error' : ''}`}
              placeholder="Optional commission amount"
              step="1"
              min="0"
            />
            {errors.commission && <span className="minimal-error">{errors.commission[0]}</span>}
          </div>

          {formData.commission && formData.rental_fee && parseNumber(formData.commission) > 0 && (
            <div className="minimal-commission-box">
              <div className="minimal-commission-title">Commission Breakdown</div>
              <div className="minimal-commission-row">
                <span>Total Rental</span>
                <span>₱{formatNumber(formData.rental_fee)}</span>
              </div>
              <div className="minimal-commission-row">
                <span>Your Commission</span>
                <span>₱{formatNumber(formData.commission)}</span>
              </div>
              <div className="minimal-commission-row">
                <span>Owner's Share</span>
                <span>₱{formatNumber(parseNumber(formData.rental_fee) - parseNumber(formData.commission))}</span>
              </div>
            </div>
          )}

          {/* Optional Fees Toggle */}
          <button
            type="button"
            onClick={() => setShowOptionalFees(!showOptionalFees)}
            className={`minimal-toggle-fees ${showOptionalFees ? 'expanded' : ''}`}
          >
            <span className="arrow">▶</span>
            {showOptionalFees ? 'Hide Optional Fees' : 'Show Optional Fees'}
          </button>

          {/* Optional Fees */}
          {showOptionalFees && (
            <div className="minimal-optional-fees">
              <div className="minimal-form-row">
                <div className="minimal-form-group">
                  <label htmlFor="reservation_fee" className="minimal-label">
                    Reservation Fee
                  </label>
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
                    className={`minimal-input ${errors.reservation_fee ? 'error' : ''}`}
                    placeholder="0"
                    step="1"
                    min="0"
                  />
                  {errors.reservation_fee && <span className="minimal-error">{errors.reservation_fee[0]}</span>}
                </div>

                <div className="minimal-form-group">
                  <label htmlFor="carwash_fee" className="minimal-label">
                    Carwash Fee
                  </label>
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
                    className={`minimal-input ${errors.carwash_fee ? 'error' : ''}`}
                    placeholder="0"
                    step="1"
                    min="0"
                  />
                  {errors.carwash_fee && <span className="minimal-error">{errors.carwash_fee[0]}</span>}
                </div>
              </div>

              <div className="minimal-form-row">
                <div className="minimal-form-group">
                  <label htmlFor="discount" className="minimal-label">
                    Discount
                  </label>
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
                    className={`minimal-input ${errors.discount ? 'error' : ''}`}
                    placeholder="0"
                    step="1"
                    min="0"
                  />
                  {errors.discount && <span className="minimal-error">{errors.discount[0]}</span>}
                </div>

                <div className="minimal-form-group">
                  <label htmlFor="additional_charges" className="minimal-label">
                    Additional Charges
                  </label>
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
                    className={`minimal-input ${errors.additional_charges ? 'error' : ''}`}
                    placeholder="0"
                    step="1"
                    min="0"
                  />
                  {errors.additional_charges && <span className="minimal-error">{errors.additional_charges[0]}</span>}
                </div>
              </div>
            </div>
          )}

          {/* Total Amount */}
          <div className="minimal-total">
            <span className="minimal-total-label">Total Amount</span>
            <span className="minimal-total-amount">₱{formatNumber(calculateTotal())}</span>
          </div>
        </div>

        {/* Status - Only in Edit Mode */}
        {isEditMode && (
          <div className="minimal-form-section">
            <h2 className="minimal-section-title">Booking Status</h2>
            <div className="minimal-form-group">
              <label htmlFor="status" className="minimal-label">
                Status<span className="required">*</span>
              </label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={`minimal-select ${errors.status ? 'error' : ''}`}
                required
              >
                <option value="scheduled">Scheduled</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              {errors.status && <span className="minimal-error">{errors.status[0]}</span>}
            </div>
          </div>
        )}

        {/* Notes */}
        <div className="minimal-form-section">
          <h2 className="minimal-section-title">Additional Notes</h2>
          <div className="minimal-form-group">
            <label htmlFor="notes" className="minimal-label">
              Notes
            </label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              className={`minimal-textarea ${errors.notes ? 'error' : ''}`}
              placeholder="Add any additional information about this booking..."
              rows="4"
            />
            {errors.notes && <span className="minimal-error">{errors.notes[0]}</span>}
          </div>
        </div>

        {/* Form Footer */}
        <div className="minimal-form-footer">
          <button
            type="submit"
            className="minimal-btn minimal-btn-primary"
            disabled={submitting}
          >
            {submitting && <span className="minimal-spinner"></span>}
            {submitting ? 'Saving...' : (isEditMode ? 'Update Booking' : 'Create Booking')}
          </button>
          <Link 
            to="/bookings" 
            className="minimal-btn minimal-btn-secondary"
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
