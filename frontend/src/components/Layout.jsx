import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved === 'true';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark-mode');
    } else {
      document.documentElement.classList.remove('dark-mode');
    }
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  const handleLogout = async () => {
    if (confirm('Are you sure you want to logout?')) {
      await logout();
      navigate('/login');
    }
  };

  return (
    <div className="app">
      <nav className="navbar">
        <div className="container">
          <h1 className="logo">JMT Car Rental System</h1>
          <ul className="nav-links">
            <li><Link to="/">Dashboard</Link></li>
            <li><Link to="/vehicles">Vehicles</Link></li>
            <li><Link to="/bookings">Bookings</Link></li>
            <li><Link to="/bookings/calendar">Calendar</Link></li>
            {user?.role === 'super_admin' && (
              <li><Link to="/admin/users">Users</Link></li>
            )}
            {/* Dark mode toggle - hidden for now
            <li>
              <button 
                onClick={() => setDarkMode(!darkMode)} 
                className="dark-mode-toggle"
                aria-label="Toggle dark mode"
              >
                {darkMode ? '○' : '●'}
              </button>
            </li>
            */}
            <li>
              <button 
                onClick={handleLogout}
                className="btn btn-secondary btn-sm"
                style={{ whiteSpace: 'nowrap' }}
              >
                Logout ({user?.name})
              </button>
            </li>
          </ul>
        </div>
      </nav>
      <main className="container main-content">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container">
          <p>&copy; 2026 JMT Car Rental System. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default Layout;
