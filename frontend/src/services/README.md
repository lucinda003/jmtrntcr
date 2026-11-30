# API Service Documentation

## Overview
Centralized API communication layer using Axios for the Rent Car application.

## File Structure
```
src/services/
  ├── api.js          # Main API service configuration
  └── README.md       # This file
```

## Setup

By default, the API service uses Vite's `/api` proxy to reach Laravel at
`http://127.0.0.1:8000`. This also works when opening the frontend through a
VS Code forwarded port, because the request is proxied from the Vite server.
To use a different API URL, set `VITE_API_URL` in the frontend environment:
```
VITE_API_URL=https://your-api-host/api
```

## Usage

### Basic Usage (Direct API calls)
```javascript
import api from './services/api';

// GET request
const response = await api.get('/vehicles');

// POST request
const response = await api.post('/vehicles', { 
  make: 'Toyota',
  model: 'Camry',
  year: 2024
});

// PUT request
const response = await api.put('/vehicles/1', { 
  make: 'Honda' 
});

// DELETE request
const response = await api.delete('/vehicles/1');
```

### Helper Methods (Recommended)
```javascript
import { apiHelpers } from './services/api';

// Vehicles
const vehicles = await apiHelpers.vehicles.getAll();
const vehicle = await apiHelpers.vehicles.getOne(1);
const newVehicle = await apiHelpers.vehicles.create(data);
const updated = await apiHelpers.vehicles.update(1, data);
await apiHelpers.vehicles.delete(1);

// Customers
const customers = await apiHelpers.customers.getAll();
const customer = await apiHelpers.customers.getOne(1);
const newCustomer = await apiHelpers.customers.create(data);
const updated = await apiHelpers.customers.update(1, data);
await apiHelpers.customers.delete(1);

// Bookings
const bookings = await apiHelpers.bookings.getAll();
const booking = await apiHelpers.bookings.getOne(1);
const newBooking = await apiHelpers.bookings.create(data);
const updated = await apiHelpers.bookings.update(1, data);
await apiHelpers.bookings.delete(1);
```

## Error Handling

The API service includes automatic error logging via interceptors. All errors are logged to the console and rejected for handling in your components:

```javascript
try {
  const response = await api.get('/vehicles');
  // Handle success
} catch (error) {
  // Error is automatically logged by interceptor
  console.error('Failed to fetch vehicles:', error);
  // Handle error in UI
}
```

## Testing

A test component is available at `src/components/ApiTest.jsx` that demonstrates:
- Making API calls
- Handling loading states
- Handling errors
- Displaying response data

To test the API service:
1. Start the Laravel backend: `php artisan serve` (in backend directory)
2. Start the React frontend: `npm run dev` (in frontend directory)
3. Visit the app and check the API Test component
4. Open browser DevTools → Network tab to see API requests

## Headers

Default headers are automatically set:
- `Content-Type: application/json`
- `Accept: application/json`

## Future Enhancements

Consider adding:
- Authentication token management
- Request interceptors for auth tokens
- Retry logic for failed requests
- Request cancellation
- Response caching
- Loading state management
