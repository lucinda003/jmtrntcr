import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/auth/Login';
import Dashboard from './pages/Dashboard';
import VehicleList from './pages/vehicles/VehicleList';
import VehicleForm from './pages/vehicles/VehicleForm';
import BookingList from './pages/bookings/BookingList';
import BookingForm from './pages/bookings/BookingForm';
import BookingCalendar from './pages/bookings/BookingCalendar';
import UserManagement from './pages/admin/UserManagement';
import './App.css';
import './components/Navbar.css';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          
          {/* Protected routes */}
          <Route path="/" element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }>
            <Route index element={<Dashboard />} />
            
            <Route path="vehicles" element={<VehicleList />} />
            <Route path="vehicles/create" element={<VehicleForm />} />
            <Route path="vehicles/:id/edit" element={<VehicleForm />} />
            
            <Route path="bookings" element={<BookingList />} />
            <Route path="bookings/calendar" element={<BookingCalendar />} />
            <Route path="bookings/create" element={<BookingForm />} />
            <Route path="bookings/:id/edit" element={<BookingForm />} />
            
            <Route path="admin/users" element={<UserManagement />} />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
