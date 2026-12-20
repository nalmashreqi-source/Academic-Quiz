import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { ApiError } from '../../../services/api/api-client';
import { useAuth } from '../../auth/hooks/use-auth';
import { CourseFormModal } from '../components/course-form-modal';
import { coursesApi } from '../services/courses-api';
import type { Course, CreateCoursePayload, UpdateCoursePayload } from '../types/course.types';

export function CoursesPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN';

  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalCourse, setModalCourse] = useState<Course | null | undefined>(undefined);

  const loadCourses = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await coursesApi.list();
      setCourses(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر تحميل المقررات.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const filteredCourses = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return courses;
    }
    return courses.filter(
      (course) =>
        course.title.toLowerCase().includes(term) || course.code.toLowerCase().includes(term),
    );
  }, [courses, search]);

  async function handleSaveCourse(payload: CreateCoursePayload | UpdateCoursePayload) {
    if (modalCourse) {
      const updated = await coursesApi.update(modalCourse.id, payload);
      setCourses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } else {
      const created = await coursesApi.create(payload as CreateCoursePayload);
      setCourses((prev) => [created, ...prev]);
    }
  }

  async function handleDeleteCourse(course: Course) {
    const confirmed = window.confirm(`هل أنت متأكد من حذف المقرر "${course.title}"؟`);
    if (!confirmed) {
      return;
    }
    try {
      await coursesApi.remove(course.id);
      setCourses((prev) => prev.filter((item) => item.id !== course.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر حذف المقرر.');
    }
  }

  return (
    <div className="dashboard-shell">
      <AppHeader />

      <main className="dashboard-main">
        <section className="page-header-row">
          <div>
            <h1>{canManage ? 'إدارة المقررات' : 'مقرراتي الدراسية'}</h1>
            <p className="muted-text">
              {canManage
                ? 'أنشئ مقرراتك وعدّلها وأضف الطلاب المسجلين لكل مقرر.'
                : 'المقررات التي تم تسجيلك فيها من قبل أساتذتك.'}
            </p>
          </div>
          {canManage && (
            <button className="btn-primary" type="button" onClick={() => setModalCourse(null)}>
              + مقرر جديد
            </button>
          )}
        </section>

        <div className="search-bar">
          <input
            type="search"
            placeholder="ابحث بالاسم أو رمز المقرر..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        {isLoading ? (
          <p className="muted-text">جارٍ تحميل المقررات...</p>
        ) : filteredCourses.length === 0 ? (
          <div className="empty-state">
            {search.trim()
              ? 'لا توجد مقررات مطابقة لبحثك.'
              : canManage
                ? 'لم تنشئ أي مقرر بعد. اضغط على "مقرر جديد" للبدء.'
                : 'لست مسجلًا في أي مقرر بعد.'}
          </div>
        ) : (
          <section className="modules-grid" aria-label="قائمة المقررات">
            {filteredCourses.map((course) => (
              <article key={course.id} className="module-card course-card">
                <span className="status-chip" dir="ltr">
                  {course.code}
                </span>
                <h2>{course.title}</h2>
                <p>{course.description || 'لا يوجد وصف مضاف لهذا المقرر.'}</p>

                <div className="card-actions">
                  <Link className="btn-link-primary" to={`/courses/${course.id}`}>
                    {canManage ? 'فتح وإدارة الطلاب' : 'عرض التفاصيل'}
                  </Link>
                  {canManage && (
                    <div className="card-icon-actions">
                      <button
                        className="btn-secondary btn-sm"
                        type="button"
                        onClick={() => setModalCourse(course)}
                      >
                        تعديل
                      </button>
                      <button
                        className="btn-danger-outline btn-sm"
                        type="button"
                        onClick={() => void handleDeleteCourse(course)}
                      >
                        حذف
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {modalCourse !== undefined && (
        <CourseFormModal
          initialCourse={modalCourse}
          onClose={() => setModalCourse(undefined)}
          onSubmit={handleSaveCourse}
        />
      )}
    </div>
  );
}
