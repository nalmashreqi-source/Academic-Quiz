import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/use-auth';
import { ROLE_LABELS, getInitials } from '../../features/auth/utils/auth-error-messages';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  badge?: string;
}

const ROUTE_TITLES: Array<{ match: (path: string) => boolean; title: string; subtitle: string }> = [
  {
    match: (p) => p === '/dashboard',
    title: 'لوحة التحكم',
    subtitle: 'نظرة عامة على النظام والأنشطة الأكاديمية',
  },
  {
    match: (p) => p === '/workspace',
    title: 'مساحة عمل الأستاذ',
    subtitle: 'إدارة المقررات ومتابعة جاهزية الاختبارات',
  },
  {
    match: (p) => p === '/courses',
    title: 'المقررات الدراسية',
    subtitle: 'إدارة المقررات والطلاب والمجموعات',
  },
  {
    match: (p) => p.startsWith('/courses/'),
    title: 'تفاصيل المقرر',
    subtitle: 'إدارة المجموعات والطلاب المسجلين',
  },
  {
<<<<<<< HEAD
    match: (p) => p.startsWith('/exams') || p.startsWith('/attempts'),
    title: 'الاختبارات والمحاولات',
    subtitle: 'أداء الاختبارات والمتابعة الفورية',
  },
  {
    match: (p) => p.startsWith('/results'),
    title: 'النتائج والتقارير',
    subtitle: 'استعراض الدرجات وسجل المحاولات',
=======
    match: (p) => p === '/exams' || p.startsWith('/exams/'),
    title: 'إدارة الاختبارات',
    subtitle: 'إنشاء الاختبارات وجدولتها ونشرها',
>>>>>>> origin/dev
  },
  {
    match: (p) => p === '/users',
    title: 'إدارة المستخدمين',
    subtitle: 'إدارة الحسابات والأدوار والصلاحيات',
  },
  {
    match: (p) => p === '/profile',
    title: 'الحساب والأمان',
    subtitle: 'البيانات الشخصية وإعدادات كلمة المرور',
  },
];

function DashboardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function WorkspaceIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
      <path d="M8 13h8" />
      <path d="M8 16h5" />
    </svg>
  );
}

function CoursesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
    </svg>
  );
}

function ExamsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
}

function ResultsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

export function AppHeader() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) {
    return null;
  }

  const isStaff = user.role === 'INSTRUCTOR' || user.role === 'ADMIN';
  const currentMeta = ROUTE_TITLES.find((entry) => entry.match(location.pathname)) ?? {
    title: 'Academia Quiz',
    subtitle: 'منصة فاهم لإدارة الاختبارات الجامعية',
  };

  const mainNav: NavItem[] = [
    { to: '/dashboard', label: 'لوحة التحكم', icon: <DashboardIcon /> },
    ...(isStaff
      ? [{ to: '/workspace', label: 'مساحة العمل', icon: <WorkspaceIcon /> }]
      : []),
    {
      to: '/courses',
      label: isStaff ? 'المقررات والطلاب' : 'مقرراتي الدراسية',
      icon: <CoursesIcon />,
    },
<<<<<<< HEAD
    ...(user.role === 'STUDENT'
      ? [
          { to: '/exams/join', label: 'الاختبارات المتاحة', icon: <ExamsIcon /> },
          { to: '/results/history', label: 'نتائجي ومحاولاتي', icon: <ResultsIcon /> },
        ]
      : []),
=======
    ...(user.role === 'INSTRUCTOR' ? [{ to: '/exams', label: 'الاختبارات', icon: <CoursesIcon /> }] : []),
>>>>>>> origin/dev
  ];

  const managementNav: NavItem[] = [
    ...(user.role === 'ADMIN'
      ? [{ to: '/users', label: 'إدارة المستخدمين', icon: <UsersIcon />, badge: 'إدارة' }]
      : []),
    { to: '/profile', label: 'إعدادات الحساب', icon: <ProfileIcon /> },
  ];

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="إغلاق القائمة الجانبية"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`app-sidebar ${mobileOpen ? 'is-open' : ''}`} aria-label="القائمة الجانبية">
        <div className="sidebar-brand-wrap">
          <Link
            to="/dashboard"
            className="sidebar-brand"
            onClick={() => setMobileOpen(false)}
          >
            <span className="brand-badge brand-badge-lg">AQ</span>
            <div className="sidebar-brand-text">
              <strong>Academia Quiz</strong>
              <span>منصة فاهم الجامعية</span>
            </div>
          </Link>
        </div>

        <nav className="sidebar-nav" aria-label="التنقل الرئيسي">
          <div className="sidebar-section">
            <span className="sidebar-section-title">العمل الأكاديمي</span>
            {mainNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  isActive ? 'sidebar-link active' : 'sidebar-link'
                }
              >
                <span className="sidebar-link-icon">{item.icon}</span>
                <span className="sidebar-link-label">{item.label}</span>
              </NavLink>
            ))}
          </div>

          <div className="sidebar-section">
            <span className="sidebar-section-title">الحساب والصلاحيات</span>
            {managementNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  isActive ? 'sidebar-link active' : 'sidebar-link'
                }
              >
                <span className="sidebar-link-icon">{item.icon}</span>
                <span className="sidebar-link-label">{item.label}</span>
                {item.badge && <span className="sidebar-pill">{item.badge}</span>}
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <Link
            to="/profile"
            className="sidebar-user-card"
            onClick={() => setMobileOpen(false)}
          >
            <span className="avatar-circle avatar-sm">{getInitials(user.fullName)}</span>
            <div className="sidebar-user-info">
              <strong>{user.fullName}</strong>
              <span>{ROLE_LABELS[user.role]}</span>
            </div>
          </Link>

          <button className="sidebar-logout-btn" type="button" onClick={logout}>
            <span className="sidebar-link-icon">
              <LogoutIcon />
            </span>
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      <header className="app-topbar">
        <div className="app-topbar-start">
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="فتح القائمة الجانبية"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <MenuIcon />
          </button>
          <div className="topbar-context">
            <strong className="topbar-title">{currentMeta.title}</strong>
            <span className="topbar-subtitle">{currentMeta.subtitle}</span>
          </div>
        </div>

        <div className="app-topbar-end">
          <span className="role-badge">{ROLE_LABELS[user.role]}</span>
          <Link to="/profile" className="topbar-user-pill">
            <span className="avatar-circle avatar-xs">{getInitials(user.fullName)}</span>
            <span className="topbar-user-name">{user.fullName}</span>
          </Link>
        </div>
      </header>
    </>
  );
}
