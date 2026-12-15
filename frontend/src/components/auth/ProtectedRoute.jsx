import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../common/StateFeedback';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <main className="container" style={{ paddingTop: '3.5rem' }}>
        <LoadingState message="Verifying your clinic session..." />
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          prefillBooking: location.state?.prefillBooking || null,
        }}
      />
    );
  }

  return children;
}
