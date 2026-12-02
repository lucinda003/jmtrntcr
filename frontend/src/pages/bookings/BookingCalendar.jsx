import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import SkeletonCalendar from '../../components/common/SkeletonCalendar';
import './BookingCalendar.css';

function BookingCalendar() {
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVehicles();
    fetchBookings();
  }, [selectedVehicle]);

  useEffect(() => {
    // Auto-jump to month when searching
    if (searchQuery && bookings.length > 0) {
      const query = searchQuery.toLowerCase();
      const matchingBooking = bookings.find(booking => {
        const customerName = booking.customer?.name?.toLowerCase() || '';
        const vehicleName = booking.vehicle?.name?.toLowerCase() || '';
        const plateNumber = booking.vehicle?.plate_number?.toLowerCase() || '';
        
        return customerName.includes(query) || 
               vehicleName.includes(query) || 
               plateNumber.includes(query);
      });

      if (matchingBooking) {
        const bookingDate = new Date(matchingBooking.scheduled_pickup);
        setCurrentMonth(bookingDate);
      }
    }
  }, [searchQuery, bookings]);

  const fetchVehicles = async () => {
    try {
      const response = await api.get('/vehicles');
      // Handle both paginated and non-paginated responses
      setVehicles(response.data.data || response.data);
    } catch (error) {
      console.error('Failed to load vehicles:', error);
    }
  };

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedVehicle !== 'all') {
        params.vehicle_id = selectedVehicle;
      }
      const response = await api.get('/bookings', { params });
      // Handle both paginated and non-paginated responses
      setBookings(response.data.data || response.data);
    } catch (error) {
      console.error('Failed to load bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateBookingStatus = async (bookingId, newStatus, event) => {
    event.preventDefault();
    event.stopPropagation();
    
    try {
      await api.put(`/bookings/${bookingId}`, { status: newStatus });
      
      // Update local state
      setBookings(prevBookings => 
        prevBookings.map(booking => 
          booking.id === bookingId 
            ? { ...booking, status: newStatus }
            : booking
        )
      );
    } catch (error) {
      console.error('Failed to update booking status:', error);
      alert('Failed to update booking status. Please try again.');
    }
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek, year, month };
  };

  const getBookingsForDate = (date) => {
    const dateBookings = [];
    
    // Filter bookings based on search query
    const filteredBookings = bookings.filter(booking => {
      if (!searchQuery) return true;
      
      const query = searchQuery.toLowerCase();
      const customerName = booking.customer?.name?.toLowerCase() || '';
      const vehicleName = booking.vehicle?.name?.toLowerCase() || '';
      const plateNumber = booking.vehicle?.plate_number?.toLowerCase() || '';
      
      return customerName.includes(query) || 
             vehicleName.includes(query) || 
             plateNumber.includes(query);
    });
    
    filteredBookings.forEach(booking => {
      const pickupDate = new Date(booking.scheduled_pickup);
      const returnDate = new Date(booking.scheduled_return);
      const currentDate = new Date(date);
      
      currentDate.setHours(0, 0, 0, 0);
      pickupDate.setHours(0, 0, 0, 0);
      returnDate.setHours(0, 0, 0, 0);

      const isPickupDate = currentDate.getTime() === pickupDate.getTime();
      const isReturnDate = currentDate.getTime() === returnDate.getTime();
      const isInBetween = currentDate > pickupDate && currentDate < returnDate;

      if (isPickupDate || isReturnDate || isInBetween) {
        dateBookings.push({
          ...booking,
          isPickupDate,
          isReturnDate,
          isInBetween
        });
      }
    });

    return dateBookings;
  };

  const changeMonth = (offset) => {
    const newDate = new Date(currentMonth);
    newDate.setMonth(newDate.getMonth() + offset);
    setCurrentMonth(newDate);
  };

  const { daysInMonth, startingDayOfWeek, year, month } = getDaysInMonth(currentMonth);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  if (loading) return (
    <div className="booking-calendar">
      <div className="page-header">
        <h1>Booking Calendar</h1>
        <Link to="/bookings" className="btn btn-secondary">
          📋 List View
        </Link>
      </div>
      <SkeletonCalendar />
    </div>
  );

  return (
    <div className="calendar-container">
      <div className="calendar-header">
        <div className="calendar-title-section">
          <h1>Booking Calendar</h1>
          <div className="month-navigation">
            <button onClick={() => changeMonth(-1)} className="btn btn-secondary">
              ← Previous
            </button>
            <h2>{monthNames[month]} {year}</h2>
            <button onClick={() => changeMonth(1)} className="btn btn-secondary">
              Next →
            </button>
          </div>
        </div>
        <div className="calendar-controls">
          <div className="filter-group search-group">
            <label htmlFor="searchQuery">Search:</label>
            <input
              type="text"
              id="searchQuery"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer, vehicle, or plate..."
            />
          </div>
          <div className="filter-group vehicle-group">
            <label htmlFor="vehicleFilter">Vehicle:</label>
            <select
              id="vehicleFilter"
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
            >
              <option value="all">All Vehicles</option>
              {vehicles.map(vehicle => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.name} - {vehicle.plate_number}
                </option>
              ))}
            </select>
          </div>
          <Link to="/bookings/create" className="btn btn-primary btn-new-booking">
            + New Booking
          </Link>
        </div>
      </div>

      <div className="legend">
        <div className="legend-item">
          <span className="legend-color scheduled"></span>
          <span>Scheduled</span>
        </div>
        <div className="legend-item">
          <span className="legend-color ongoing"></span>
          <span>Ongoing</span>
        </div>
        <div className="legend-item">
          <span className="legend-color completed"></span>
          <span>Completed</span>
        </div>
        <div className="legend-item">
          <span className="legend-color cancelled"></span>
          <span>Cancelled</span>
        </div>
      </div>

      <div className="calendar-grid-wrapper">
        <div className="calendar-grid">
          <div className="calendar-days-header">
            {dayNames.map(day => (
              <div key={day} className="calendar-day-name">
                {day}
              </div>
            ))}
          </div>

          <div className="calendar-days">
          {/* Empty cells for days before month starts */}
          {Array.from({ length: startingDayOfWeek }).map((_, index) => (
            <div key={`empty-${index}`} className="calendar-day empty"></div>
          ))}

          {/* Days of the month */}
          {Array.from({ length: daysInMonth }).map((_, index) => {
            const day = index + 1;
            const date = new Date(year, month, day);
            const dayBookings = getBookingsForDate(date);
            const isToday = 
              date.getDate() === new Date().getDate() &&
              date.getMonth() === new Date().getMonth() &&
              date.getFullYear() === new Date().getFullYear();

            // Determine primary status for the day (priority: ongoing > scheduled > completed > cancelled)
            let dayStatus = '';
            if (dayBookings.length > 0) {
              if (dayBookings.some(b => b.status === 'ongoing')) {
                dayStatus = 'has-ongoing';
              } else if (dayBookings.some(b => b.status === 'scheduled')) {
                dayStatus = 'has-scheduled';
              } else if (dayBookings.some(b => b.status === 'completed')) {
                dayStatus = 'has-completed';
              } else if (dayBookings.some(b => b.status === 'cancelled')) {
                dayStatus = 'has-cancelled';
              }
            }

            return (
              <div
                key={day}
                className={`calendar-day ${isToday ? 'today' : ''} ${dayStatus}`}
              >
                <div className="day-number">{day}</div>
                <div className="day-bookings">
                  {dayBookings.slice(0, 3).map(booking => {
                    const pickupTime = new Date(booking.scheduled_pickup).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true
                    });
                    const returnTime = new Date(booking.scheduled_return).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true
                    });

                    return (
                      <div
                        key={booking.id}
                        className={`booking-item ${booking.status}`}
                        title={`${booking.customer?.name} - ${booking.vehicle?.name} - ₱${booking.total_amount}`}
                      >
                        <div className="booking-status-dropdown">
                          <select 
                            value={booking.status}
                            onChange={(e) => updateBookingStatus(booking.id, e.target.value, e)}
                            onClick={(e) => e.stopPropagation()}
                            className={`status-select ${booking.status}`}
                          >
                            <option value="scheduled">Scheduled</option>
                            <option value="ongoing">Ongoing</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                        <Link 
                          to={`/bookings/${booking.id}/edit`}
                          className="booking-details-link"
                        >
                          <div className="booking-customer">{booking.customer?.name}</div>
                          <div className="booking-vehicle">
                            {booking.vehicle?.name}
                            <br />
                            {booking.vehicle?.plate_number}
                          </div>
                          {booking.isPickupDate && (
                            <div className="booking-time">Pickup: {pickupTime}</div>
                          )}
                          {booking.isReturnDate && (
                            <div className="booking-time">Return: {returnTime}</div>
                          )}
                        </Link>
                      </div>
                    );
                  })}
                  {dayBookings.length > 3 && (
                    <div className="booking-more">
                      +{dayBookings.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      </div>

      <div className="calendar-footer">
        <Link to="/bookings" className="btn btn-secondary">
          View List
        </Link>
      </div>
    </div>
  );
}

export default BookingCalendar;
