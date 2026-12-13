import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

// Wraps login and register: someone already logged in has no reason to see
// them. They go to the page they were trying to open before being asked to
// log in (set by ProtectedRoute), or to the home page.
export default function GuestRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    const destination = location.state?.from?.pathname || '/';
    return <Navigate to={destination} replace />;
  }
  return <Outlet />;
}