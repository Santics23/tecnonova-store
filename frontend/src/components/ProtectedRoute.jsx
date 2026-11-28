import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Loader } from './Feedback.jsx';

export default function ProtectedRoute({ roles }) {
  const { user, isAuthenticated, checkingSession } = useAuth();
  const location = useLocation();

  if (checkingSession) {
    return <Loader text="Verificando sesión..." />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
