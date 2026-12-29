import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { workspaceApi } from '../services/workspace-api';
import type { InstructorWorkspace } from '../types/auth.types';
import {
  ROLE_LABELS,
  formatArabicDate,
  formatAuthError,
  getInitials,
} from '../utils/auth-error-messages';

type ViewMode = 'table' | 'grid';
type SortMode = 'updated' | 'readiness' | 'students' | 'title';

const VIEW_PREF_KEY = 'academia_quiz_workspace_view';

function readStoredViewMode(): ViewMode {
  const saved = localStorage.getItem(VIEW_PREF_KEY);
  return saved === 'grid' ? 'grid' : 'table';
}

export function WorkspacePage() {
  const [workspace, setWorkspace] = useState<InstructorWorkspace | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('updated');
  const [viewMode, setViewMode] = useState<ViewMode>(() => readStoredViewMode());

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await workspaceApi.getInstructorWorkspace();
      setWorkspace(data);
    } catch (err) {
      setError(formatAuthError(err, 'تعذر تحميل بيانات مساحة العمل.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  function handleChangeView(mode: ViewMode) {
    setViewMode(mode);
    localStorage.setItem(VIEW_PREF_KEY, mode);
  }

  const filteredCourses = useMemo(() => {
    const courses = workspace?.courses ?? [];
    const term = search.trim().toLowerCase();
    const matched = term
      ? courses.filter(
          (course) =>
            course.title.toLowerCase().includes(term) ||
            course.code.toLowerCase().includes(term) ||
            course.instructorName.toLowerCase().includes(term),
        )
      : courses;

    return [...matched].sort((a, b) => {
      if (sortBy === 'readiness') return b.readinessPercent - a.readinessPercent;
      if (sortBy === 'students') return b.studentsCount - a.studentsCount;
      if (sortBy === 'title') return a.title.localeCompare(b.title, 'ar');
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [workspace, search, sortBy]);

  const owner = workspace?.owner;
  const metrics = workspace?.metrics;
  const readiness = workspace?.readinessSummary;

  return (
    <div className="dashboard-shell">
      <AppHeader />

      <main className="dashboard-main">
        <section className="page-header-row">
          <div>
            <h1>مساحة عمل الأستاذ</h1>
            <p className="muted-text">
              مركز متابعة المقررات، الطلاب، المجموعات، وجاهزية الاختبارات مرتبطة مباشرة بقاعدة البيانات.
            </p>
          </div>
          <div className="inline-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void loadWorkspace()}
              disabled={isLoading}
            >
              تحديث البيانات
            </button>
            <Link to="/courses" className="btn-primary btn-as-link">
              إدارة المقررات
            </Link>
          </div>
        </section>

        {error && (
          <div className="alert-error alert-with-action" role="alert">
            <span>{error}</span>
            <button type="button" className="btn-secondary btn-sm" onClick={() => void loadWorkspace()}>
              إعادة المحاولة
            </button>
          </div>
        )}

        <section className="workspace-info-grid" aria-label="ملخص مساحة العمل">
          <article className="panel-card workspace-owner-card">
            <div className="owner-header">
              <span className="avatar-circle avatar-lg">
                {owner ? getInitials(owner.fullName) : 'AQ'}
              </span>
              <div className="owner-copy">
                <span className="role-badge">
                  {owner ? ROLE_LABELS[owner.role] : '—'}
                </span>
                <h2>{owner?.fullName ?? 'جارٍ التحميل...'}</h2>
                <p className="muted-text" dir="ltr">
                  {owner?.email ?? ''}
                </p>
              </div>
            </div>

            <dl className="meta-dl">
              <div>
                <dt>معرّف المالك</dt>
                <dd dir="ltr">{owner ? `#${owner.id}` : '—'}</dd>
              </div>
              <div>
                <dt>حالة الحساب</dt>
                <dd>
                  <span className="status-active">نشط</span>
                </dd>
              </div>
              <div>
                <dt>تاريخ الانضمام</dt>
                <dd>{owner ? formatArabicDate(owner.createdAt) : '—'}</dd>
              </div>
            </dl>

            <div className="owner-actions">
              <Link to="/profile" className="btn-secondary btn-sm btn-as-link">
                تعديل بيانات مساحة العمل
              </Link>
            </div>
          </article>

          <article className="panel-card readiness-card">
            <div className="panel-header">
              <h2>جاهزية المقررات للاختبارات</h2>
              <p className="muted-text">نسبة اكتمال المتطلبات الأساسية لكل مقرر دراسي.</p>
            </div>

            <div className="readiness-bars">
              <ReadinessRow
                label="مقررات بها طلاب مسجلون"
                value={readiness?.coursesWithStudents ?? 0}
                total={readiness?.totalCourses ?? 0}
              />
              <ReadinessRow
                label="مقررات منظّمة في مجموعات"
                value={readiness?.coursesWithGroups ?? 0}
                total={readiness?.totalCourses ?? 0}
              />
              <ReadinessRow
                label="مقررات بها أسئلة في البنك"
                value={readiness?.coursesWithQuestions ?? 0}
                total={readiness?.totalCourses ?? 0}
              />
              <ReadinessRow
                label="مقررات بها اختبارات منشورة"
                value={readiness?.coursesWithPublishedExams ?? 0}
                total={readiness?.totalCourses ?? 0}
              />
            </div>

            <div className="workspace-mini-stats">
              <div>
                <strong>{metrics?.enrollmentsCount ?? 0}</strong>
                <span>تسجيل طالب</span>
              </div>
              <div>
                <strong>{metrics?.groupsCount ?? 0}</strong>
                <span>مجموعة</span>
              </div>
              <div>
                <strong>{metrics?.questionsCount ?? 0}</strong>
                <span>سؤال</span>
              </div>
              <div>
                <strong>{metrics?.examsCount ?? 0}</strong>
                <span>اختبار</span>
              </div>
            </div>
          </article>
        </section>

        <section className="panel-card">
          <div className="panel-header-row">
            <div>
              <h2>مقررات مساحة العمل ({filteredCourses.length})</h2>
              <p className="muted-text">
                يعرض هذا القسم بيانات المقررات الحقيقية من وحدة Courses & Groups.
              </p>
            </div>
            <div className="segmented-control" role="group" aria-label="طريقة العرض (تفضيل محلي بالمتصفح)">
              <button
                type="button"
                className={viewMode === 'table' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => handleChangeView('table')}
              >
                جدول
              </button>
              <button
                type="button"
                className={viewMode === 'grid' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => handleChangeView('grid')}
              >
                بطاقات
              </button>
            </div>
          </div>

          <div className="filters-row workspace-filters">
            <input
              type="search"
              placeholder="ابحث برمز المقرر أو اسمه..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortMode)}
              aria-label="ترتيب المقررات"
            >
              <option value="updated">الأحدث تحديثًا</option>
              <option value="readiness">الأعلى جاهزية</option>
              <option value="students">الأكثر طلابًا</option>
              <option value="title">أبجديًا</option>
            </select>
          </div>

          {isLoading ? (
            <div className="skeleton-list" aria-busy="true">
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="empty-state">
              <p>
                {search.trim()
                  ? 'لا توجد مقررات مطابقة لبحثك.'
                  : 'لا توجد مقررات في مساحة عملك حتى الآن. أنشئ مقررًا من صفحة إدارة المقررات.'}
              </p>
              <Link to="/courses" className="btn-primary btn-sm btn-as-link">
                الانتقال إلى المقررات
              </Link>
            </div>
          ) : viewMode === 'table' ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>الرمز</th>
                    <th>المقرر</th>
                    <th>الطلاب</th>
                    <th>المجموعات</th>
                    <th>الأسئلة</th>
                    <th>الاختبارات</th>
                    <th>الجاهزية</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.map((course) => (
                    <tr key={course.id}>
                      <td>
                        <span className="code-pill" dir="ltr">
                          {course.code}
                        </span>
                      </td>
                      <td>
                        <div className="table-course-cell">
                          <strong>{course.title}</strong>
                          <span>{course.description || 'بدون وصف'}</span>
                        </div>
                      </td>
                      <td>{course.studentsCount}</td>
                      <td>{course.groupsCount}</td>
                      <td>{course.questionsCount}</td>
                      <td>
                        {course.publishedExamsCount}/{course.examsCount}
                      </td>
                      <td>
                        <div className="readiness-inline">
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${course.readinessPercent}%` }}
                            />
                          </div>
                          <span dir="ltr">{course.readinessPercent}%</span>
                        </div>
                      </td>
                      <td>
                        <Link to={`/courses/${course.id}`} className="table-action-link">
                          فتح المقرر
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="modules-grid workspace-cards-grid">
              {filteredCourses.map((course) => (
                <article key={course.id} className="module-card course-card">
                  <div className="module-card-top">
                    <span className="code-pill" dir="ltr">
                      {course.code}
                    </span>
                    <span className="status-chip" dir="ltr">
                      {course.readinessPercent}% جاهز
                    </span>
                  </div>
                  <h3>{course.title}</h3>
                  <p>{course.description || 'لا يوجد وصف مضاف لهذا المقرر.'}</p>

                  <div className="readiness-checklist">
                    <span className={course.hasStudents ? 'check-ok' : 'check-pending'}>
                      {course.studentsCount} طالب
                    </span>
                    <span className={course.hasGroups ? 'check-ok' : 'check-pending'}>
                      {course.groupsCount} مجموعة
                    </span>
                    <span className={course.hasQuestions ? 'check-ok' : 'check-pending'}>
                      {course.questionsCount} سؤال
                    </span>
                    <span className={course.hasPublishedExam ? 'check-ok' : 'check-pending'}>
                      {course.publishedExamsCount} منشور
                    </span>
                  </div>

                  <div className="card-actions">
                    <Link className="btn-link-primary" to={`/courses/${course.id}`}>
                      إدارة المقرر والطلاب ←
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          <p className="pref-note">
            ملاحظة: خيار عرض «جدول / بطاقات» محفوظ محليًا في متصفحك فقط، بينما جميع بيانات المقررات والإحصائيات مصدرها قاعدة البيانات مباشرة.
          </p>
        </section>
      </main>
    </div>
  );
}

function ReadinessRow({ label, value, total }: { label: string; value: number; total: number }) {
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="readiness-row">
      <div className="readiness-row-head">
        <span>{label}</span>
        <strong dir="ltr">
          {value}/{total}
        </strong>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
