import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/use-auth';
import type { UserRole } from '../../features/auth/types/auth.types';

export function RoleRoute({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="loading-screen" aria-live="polite">
        <p>جارٍ التحقق من الصلاحيات...</p>
      </main>
    );
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
