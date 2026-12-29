import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/use-auth';

const ROLE_LABELS = {
  ADMIN: 'مسؤول النظام',
  INSTRUCTOR: 'أستاذ',
  STUDENT: 'طالب',
} as const;

export function AppHeader() {
  const { user, logout } = useAuth();
  if (!user) {
    return null;
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <Link to="/dashboard" className="auth-brand brand-link">
          <span className="brand-badge">AQ</span>
          <div>
            <strong>Academia Quiz</strong>
            <span className="brand-sub">منصة فاهم للاختبارات الجامعية</span>
          </div>
        </Link>

        <nav className="topbar-nav" aria-label="التنقل الرئيسي">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            الرئيسية
          </NavLink>
          <NavLink
            to="/courses"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            المقررات
          </NavLink>
          {(user.role === 'ADMIN' || user.role === 'INSTRUCTOR') && (
            <NavLink
              to="/question-bank"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              بنك الأسئلة
            </NavLink>
          )}
          {user.role === 'ADMIN' && (
            <NavLink
              to="/users"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              المستخدمون
            </NavLink>
          )}
          <NavLink
            to="/profile"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            حسابي
          </NavLink>
        </nav>
      </div>

      <div className="topbar-user">
        <div className="user-meta">
          <strong>{user.fullName}</strong>
          <span className="role-badge">{ROLE_LABELS[user.role]}</span>
        </div>
        <button className="btn-secondary" type="button" onClick={logout}>
          تسجيل الخروج
        </button>
      </div>
    </header>
  );
}
