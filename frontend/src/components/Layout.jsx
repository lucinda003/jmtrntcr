import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark-mode', darkMode);
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    if (confirm('Are you sure you want to logout?')) {
      await logout();
      navigate('/login');
    }
  };

  const linkClassName = ({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`;
  const isBookingsRoute = location.pathname === '/bookings' ||
    (location.pathname.startsWith('/bookings/') && location.pathname !== '/bookings/calendar');

  return (
    <div className="app">
      <nav className="navbar" aria-label="Primary navigation">
        <div className="container navbar-inner">
          <Link to="/" className="brand" onClick={closeMobileMenu}>JMT Car Rental System</Link>
          <button
            type="button"
            className={`nav-toggle${mobileMenuOpen ? ' is-open' : ''}`}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMobileMenuOpen(open => !open)}
          >
            <span aria-hidden="true"></span>
            <span aria-hidden="true"></span>
            <span aria-hidden="true"></span>
          </button>
          <ul id="primary-navigation" className={`nav-links${mobileMenuOpen ? ' is-open' : ''}`}>
            <li><NavLink to="/" end className={linkClassName} onClick={closeMobileMenu}>Dashboard</NavLink></li>
            <li><NavLink to="/vehicles" className={linkClassName} onClick={closeMobileMenu}>Vehicles</NavLink></li>
            <li>
              <NavLink to="/bookings" className={() => `nav-link${isBookingsRoute ? ' is-active' : ''}`} onClick={closeMobileMenu}>
                Bookings
              </NavLink>
            </li>
            <li><NavLink to="/bookings/calendar" className={linkClassName} onClick={closeMobileMenu}>Calendar</NavLink></li>
            {user?.role === 'super_admin' && (
              <li><NavLink to="/admin/users" className={linkClassName} onClick={closeMobileMenu}>Users</NavLink></li>
            )}
            <li className="nav-logout-item">
              <button type="button" onClick={handleLogout} className="nav-logout">Logout</button>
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
