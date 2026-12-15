import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';

export function RoleProtectedRoute({ allowedRoles = ['PATIENT'], children }) {
  const { user, initializing } = useAuth();

  return (
    <ProtectedRoute>
      {!initializing && user && !allowedRoles.includes(user.role) ? (
        <Navigate to="/" replace />
      ) : (
        children
      )}
    </ProtectedRoute>
  );
}
