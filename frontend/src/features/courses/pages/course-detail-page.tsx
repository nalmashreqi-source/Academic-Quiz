import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { ApiError } from '../../../services/api/api-client';
import { useAuth } from '../../auth/hooks/use-auth';
import { CourseStudentsPanel } from '../../students/components/course-students-panel';
import { CourseFormModal } from '../components/course-form-modal';
import { coursesApi } from '../services/courses-api';
import type { Course, UpdateCoursePayload } from '../types/course.types';

export function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const numericId = Number(courseId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN';

  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const loadCourse = useCallback(async () => {
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setError('معرّف المقرر غير صالح.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await coursesApi.getById(numericId);
      setCourse(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر تحميل بيانات المقرر.');
    } finally {
      setIsLoading(false);
    }
  }, [numericId]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  async function handleUpdate(payload: UpdateCoursePayload) {
    if (!course) {
      return;
    }
    const updated = await coursesApi.update(course.id, payload);
    setCourse(updated);
  }

  return (
    <div className="dashboard-shell">
      <AppHeader />

      <main className="dashboard-main">
        <div className="breadcrumb">
          <Link to="/courses">← العودة إلى المقررات</Link>
        </div>

        {isLoading ? (
          <p className="muted-text">جارٍ تحميل بيانات المقرر...</p>
        ) : error || !course ? (
          <section className="panel-card">
            <div className="alert-error" role="alert">
              {error ?? 'المقرر غير موجود.'}
            </div>
            <button className="btn-secondary" type="button" onClick={() => navigate('/courses')}>
              العودة للمقررات
            </button>
          </section>
        ) : (
          <>
            <section className="welcome-card course-detail-header">
              <div>
                <span className="status-chip" dir="ltr">
                  {course.code}
                </span>
                <h1>{course.title}</h1>
                <p>{course.description || 'لا يوجد وصف مضاف لهذا المقرر.'}</p>
              </div>
              {canManage && (
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                >
                  تعديل المقرر
                </button>
              )}
            </section>

            {canManage ? (
              <CourseStudentsPanel courseId={course.id} />
            ) : (
              <section className="panel-card">
                <h2>اختبارات المقرر</h2>
                <p className="muted-text">
                  ستظهر الاختبارات المنشورة لهذا المقرر عند إكمال المرحلة 5.
                </p>
              </section>
            )}
          </>
        )}
      </main>

      {isEditOpen && course && (
        <CourseFormModal
          initialCourse={course}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleUpdate}
        />
      )}
    </div>
  );
}
