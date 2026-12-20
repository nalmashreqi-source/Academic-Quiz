import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/use-auth';

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="loading-screen" aria-live="polite">
        <p>جارٍ التحقق من الجلسة...</p>
      </main>
    );
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="loading-screen" aria-live="polite">
        <p>جارٍ التحميل...</p>
      </main>
    );
  }

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
