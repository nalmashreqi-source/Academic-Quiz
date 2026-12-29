import { Link, Outlet } from 'react-router-dom';
import { AppHeader } from '../layouts/app-header';
import { useAuth } from '../../features/auth/hooks/use-auth';
import type { UserRole } from '../../features/auth/types/auth.types';
import { ROLE_LABELS } from '../../features/auth/utils/auth-error-messages';

export function RoleRoute({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="loading-screen" aria-live="polite">
        <div className="loading-card">
          <span className="spinner" aria-hidden="true" />
          <p>جارٍ التحقق من الصلاحيات...</p>
        </div>
      </main>
    );
  }

  if (!user || !allowedRoles.includes(user.role)) {
    const allowedText = allowedRoles.map((role) => ROLE_LABELS[role]).join(' أو ');
    return (
      <div className="dashboard-shell">
        <AppHeader />
        <main className="dashboard-main">
          <section className="panel-card access-denied-card" role="alert">
            <div className="access-denied-code">403</div>
            <h1>غير مصرح لك بالوصول إلى هذه الصفحة</h1>
            <p className="muted-text">
              هذه الصفحة مخصصة لحسابات <strong>{allowedText}</strong> فقط. إذا كنت تعتقد أن
              هذا خطأ، تواصل مع مسؤول النظام لمراجعة صلاحيات حسابك.
            </p>
            <div className="inline-actions">
              <Link to="/dashboard" className="btn-primary btn-as-link">
                العودة إلى لوحة التحكم
              </Link>
              <Link to="/profile" className="btn-secondary btn-as-link">
                عرض حسابي
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return <Outlet />;
}
