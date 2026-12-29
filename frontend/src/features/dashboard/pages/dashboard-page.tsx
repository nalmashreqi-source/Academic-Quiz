import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { useAuth } from '../../auth/hooks/use-auth';
import { workspaceApi } from '../../auth/services/workspace-api';
import type { WorkspaceOverview } from '../../auth/types/auth.types';
import {
  ROLE_LABELS,
  formatArabicDate,
  formatAuthError,
  getInitials,
} from '../../auth/utils/auth-error-messages';

export function DashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<WorkspaceOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await workspaceApi.getOverview();
      setOverview(data);
    } catch (err) {
      setError(formatAuthError(err, 'تعذر تحميل بيانات لوحة التحكم.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (!user) {
    return null;
  }

  const isStaff = user.role === 'INSTRUCTOR' || user.role === 'ADMIN';
  const isAdmin = user.role === 'ADMIN';
  const metrics = overview?.metrics;

  return (
    <div className="dashboard-shell">
      <AppHeader />

      <main className="dashboard-main">
        <section className="hero-banner">
          <div className="hero-banner-copy">
            <span className="hero-badge">{ROLE_LABELS[user.role]}</span>
            <h1>مرحبًا، {user.fullName}</h1>
            <p>
              {isAdmin
                ? 'راقب حالة المنصة، المستخدمين، والمقررات الجامعية من لوحة تحكم واحدة.'
                : isStaff
                  ? 'تابع مقرراتك الدراسية والطلاب المسجلين وجاهزية المجموعات والاختبارات.'
                  : 'استعرض مقرراتك المسجّل بها وحالة حسابك الجامعي.'}
            </p>
          </div>
          <div className="hero-banner-actions">
            {isStaff && (
              <Link className="btn-hero-primary" to="/workspace">
                فتح مساحة العمل
              </Link>
            )}
            <Link className="btn-hero-secondary" to="/courses">
              {isStaff ? 'إدارة المقررات' : 'مقرراتي الدراسية'}
            </Link>
          </div>
        </section>

        {error && (
          <div className="alert-error alert-with-action" role="alert">
            <span>{error}</span>
            <button type="button" className="btn-secondary btn-sm" onClick={() => void loadOverview()}>
              إعادة المحاولة
            </button>
          </div>
        )}

        <section className="kpi-grid" aria-label="المؤشرات الرئيسية">
          <article className="kpi-card">
            <span className="kpi-label">{isAdmin ? 'إجمالي المقررات' : isStaff ? 'مقرراتي' : 'مقرراتي المسجلة'}</span>
            <strong className="kpi-value">{isLoading ? '—' : (metrics?.coursesCount ?? 0)}</strong>
            <span className="kpi-meta">{isStaff ? 'مرتبطة مباشرة بقاعدة البيانات' : 'مسجّل فيها حاليًا'}</span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">المجموعات الدراسية</span>
            <strong className="kpi-value">{isLoading ? '—' : (metrics?.groupsCount ?? 0)}</strong>
            <span className="kpi-meta">ضمن المقررات الحالية</span>
          </article>

          {isStaff ? (
            <article className="kpi-card">
              <span className="kpi-label">الطلاب المسجلون</span>
              <strong className="kpi-value">{isLoading ? '—' : (metrics?.uniqueStudentsCount ?? 0)}</strong>
              <span className="kpi-meta">{metrics?.enrollmentsCount ?? 0} عملية تسجيل بالمقررات</span>
            </article>
          ) : (
            <article className="kpi-card">
              <span className="kpi-label">الاختبارات المنشورة</span>
              <strong className="kpi-value">{isLoading ? '—' : (metrics?.publishedExamsCount ?? 0)}</strong>
              <span className="kpi-meta">{metrics?.attemptsCount ?? 0} محاولة مسجّلة</span>
            </article>
          )}

          {isAdmin ? (
            <article className="kpi-card">
              <span className="kpi-label">إجمالي المستخدمين</span>
              <strong className="kpi-value">{isLoading ? '—' : (metrics?.totalUsersCount ?? 0)}</strong>
              <span className="kpi-meta">
                {metrics?.activeUsersCount ?? 0} نشط · {metrics?.inactiveUsersCount ?? 0} معطّل
              </span>
            </article>
          ) : (
            <article className="kpi-card">
              <span className="kpi-label">{isStaff ? 'بنك الأسئلة' : 'الأسئلة المتاحة'}</span>
              <strong className="kpi-value">{isLoading ? '—' : (metrics?.questionsCount ?? 0)}</strong>
              <span className="kpi-meta">
                {metrics?.examsCount ?? 0} اختبار ({metrics?.publishedExamsCount ?? 0} منشور)
              </span>
            </article>
          )}
        </section>

        <div className={isAdmin ? 'dashboard-content-grid has-side' : 'dashboard-content-grid'}>
          <section className="panel-card">
            <div className="panel-header-row">
              <div>
                <h2>{isAdmin ? 'أحدث المقررات على المنصة' : isStaff ? 'المقررات النشطة' : 'مقرراتي الدراسية'}</h2>
                <p className="muted-text">بيانات حية متزامنة مع وحدة المقررات والطلاب والمجموعات.</p>
              </div>
              <Link to="/courses" className="btn-link-primary">
                عرض الكل ←
              </Link>
            </div>

            {isLoading ? (
              <div className="skeleton-list" aria-busy="true">
                <div className="skeleton-row" />
                <div className="skeleton-row" />
                <div className="skeleton-row" />
              </div>
            ) : !overview || overview.courses.length === 0 ? (
              <div className="empty-state">
                <p>
                  {isStaff
                    ? 'لا توجد مقررات مسجلة بعد. ابدأ بإنشاء أول مقرر من صفحة المقررات.'
                    : 'لست مسجلًا في أي مقرر دراسي بعد.'}
                </p>
                {isStaff && (
                  <Link to="/courses" className="btn-primary btn-sm btn-as-link">
                    الانتقال لإدارة المقررات
                  </Link>
                )}
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>رمز المقرر</th>
                      <th>عنوان المقرر</th>
                      {isAdmin && <th>الأستاذ</th>}
                      <th>الطلاب</th>
                      <th>المجموعات</th>
                      <th>آخر تحديث</th>
                      <th>إجراء</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.courses.slice(0, 6).map((course) => (
                      <tr key={course.id}>
                        <td>
                          <span className="code-pill" dir="ltr">
                            {course.code}
                          </span>
                        </td>
                        <td>
                          <strong className="cell-title">{course.title}</strong>
                        </td>
                        {isAdmin && <td>{course.instructorName}</td>}
                        <td>{course.studentsCount}</td>
                        <td>{course.groupsCount}</td>
                        <td className="muted-cell">{formatArabicDate(course.updatedAt)}</td>
                        <td>
                          <Link className="table-action-link" to={`/courses/${course.id}`}>
                            {isStaff ? 'إدارة' : 'عرض'}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {isAdmin && (
            <section className="panel-card">
              <div className="panel-header-row">
                <div>
                  <h2>أحدث المستخدمين</h2>
                  <p className="muted-text">آخر الحسابات المسجلة في النظام.</p>
                </div>
                <Link to="/users" className="btn-link-primary">
                  إدارة ←
                </Link>
              </div>

              {isLoading ? (
                <div className="skeleton-list">
                  <div className="skeleton-row" />
                  <div className="skeleton-row" />
                </div>
              ) : !overview || overview.recentUsers.length === 0 ? (
                <div className="empty-state">لا توجد حسابات حديثة.</div>
              ) : (
                <ul className="compact-user-list">
                  {overview.recentUsers.map((account) => (
                    <li key={account.id} className="compact-user-item">
                      <span className="avatar-circle avatar-sm">{getInitials(account.fullName)}</span>
                      <div className="compact-user-meta">
                        <strong>{account.fullName}</strong>
                        <span dir="ltr">{account.email}</span>
                      </div>
                      <span className={`role-mini role-mini-${account.role.toLowerCase()}`}>
                        {ROLE_LABELS[account.role]}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <section className="panel-card">
          <div className="panel-header">
            <h2>وحدات المنصة</h2>
            <p className="muted-text">حالة التكامل مع بقية وحدات نظام Academia Quiz – فاهم.</p>
          </div>
          <div className="modules-grid">
            <article className="module-card module-card-live">
              <div className="module-card-top">
                <span className="status-active">مفعّل</span>
              </div>
              <h3>المصادقة ومساحة العمل</h3>
              <p>تسجيل الدخول، الحساب الشخصي، إدارة الصلاحيات، ولوحة معلومات الأستاذ.</p>
              <Link className="btn-link-primary" to={isStaff ? '/workspace' : '/profile'}>
                {isStaff ? 'فتح مساحة العمل ←' : 'إدارة حسابي ←'}
              </Link>
            </article>

            <article className="module-card module-card-live">
              <div className="module-card-top">
                <span className="status-active">مفعّل</span>
              </div>
              <h3>المقررات والطلاب والمجموعات</h3>
              <p>إنشاء المقررات، تسجيل الطلاب، وتنظيم المجموعات الدراسية.</p>
              <Link className="btn-link-primary" to="/courses">
                فتح المقررات ←
              </Link>
            </article>

            <article className="module-card">
              <div className="module-card-top">
                <span className="status-chip">المرحلة التالية</span>
              </div>
              <h3>بنك الأسئلة</h3>
              <p>إنشاء وإدارة أسئلة الاختيار من متعدد وربطها بالمقررات.</p>
              <span className="muted-text">قيد التطوير ضمن وحدة الأسئلة</span>
            </article>

            <article className="module-card">
              <div className="module-card-top">
                <span className="status-chip">المرحلة التالية</span>
              </div>
              <h3>الاختبارات والنتائج</h3>
              <p>نشر الاختبارات، رموز الدخول، المحاولات، ومراجعة الدرجات.</p>
              <span className="muted-text">قيد التطوير ضمن وحدة الاختبارات</span>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}
