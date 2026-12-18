import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Spinner from './Spinner';

/**
 * Login and register pages: a logged-in user is sent on to the page they originally
 * asked for (if ProtectedRoute redirected them here), or to the dashboard.
 */
export default function PublicOnlyRoute() {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner fullPage label="Checking your session..." />;
  if (user) return <Navigate to={location.state?.from?.pathname ?? '/'} replace />;
  return <Outlet />;
}
