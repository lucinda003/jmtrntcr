import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div className="loading">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.is_active) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
      }}>
        <div style={{
          background: 'var(--error-bg)',
          color: 'var(--error)',
          padding: '2rem',
          borderRadius: '14px',
          border: '2px solid var(--error-border)',
          textAlign: 'center',
        }}>
          <h2>Account Disabled</h2>
          <p>Your account has been disabled. Please contact the administrator.</p>
        </div>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
