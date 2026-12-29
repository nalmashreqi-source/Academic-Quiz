import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { useAuth } from '../../auth/hooks/use-auth';
import { CourseGroupsPanel } from '../../groups/components/course-groups-panel';
import { groupsApi } from '../../groups/services/groups-api';
import { CourseStudentsPanel } from '../../students/components/course-students-panel';
import { CourseFormModal } from '../components/course-form-modal';
import { coursesApi } from '../services/courses-api';
import type {
  Course,
  EnrolledStudent,
  GroupSummary,
  UpdateCoursePayload,
} from '../types/course.types';
import { formatCourseError } from '../utils/course-error-messages';

export function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const numericId = Number(courseId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN';

  const [course, setCourse] = useState<Course | null>(null);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isManagementLoading, setIsManagementLoading] = useState(false);
  const [managementError, setManagementError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Monotonic request IDs prevent stale responses from overwriting newer course/panel state.
  const courseRequestIdRef = useRef(0);
  const managementRequestIdRef = useRef(0);
  const activeCourseIdRef = useRef<number | null>(null);

  const loadManagementData = useCallback(async (id: number) => {
    const requestId = ++managementRequestIdRef.current;
    setIsManagementLoading(true);
    setManagementError(null);
    try {
      const [nextGroups, nextStudents] = await Promise.all([
        groupsApi.list(id),
        coursesApi.listStudents(id),
      ]);
      if (requestId !== managementRequestIdRef.current || activeCourseIdRef.current !== id) {
        return;
      }
      setGroups(nextGroups);
      setStudents(nextStudents);
    } catch (err) {
      if (requestId !== managementRequestIdRef.current || activeCourseIdRef.current !== id) {
        return;
      }
      setManagementError(formatCourseError(err, 'تعذر تحميل بيانات المجموعات والطلاب.'));
    } finally {
      if (requestId === managementRequestIdRef.current) {
        setIsManagementLoading(false);
      }
    }
  }, []);

  const loadCourse = useCallback(async () => {
    const requestId = ++courseRequestIdRef.current;
    // Invalidate any pending management requests from a previous course.
    managementRequestIdRef.current += 1;
    activeCourseIdRef.current = null;

    if (!Number.isInteger(numericId) || numericId <= 0) {
      setCourse(null);
      setGroups([]);
      setStudents([]);
      setError('معرّف المقرر غير صالح.');
      setIsLoading(false);
      setIsManagementLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setCourse(null);
    setGroups([]);
    setStudents([]);
    setManagementError(null);
    try {
      const data = await coursesApi.getById(numericId);
      if (requestId !== courseRequestIdRef.current) {
        return;
      }
      activeCourseIdRef.current = data.id;
      setCourse(data);
      if (canManage) {
        await loadManagementData(data.id);
      }
    } catch (err) {
      if (requestId !== courseRequestIdRef.current) {
        return;
      }
      setError(formatCourseError(err, 'تعذر تحميل بيانات المقرر.'));
    } finally {
      if (requestId === courseRequestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [numericId, canManage, loadManagementData]);

  useEffect(() => {
    void loadCourse();
    return () => {
      courseRequestIdRef.current += 1;
      managementRequestIdRef.current += 1;
    };
  }, [loadCourse]);

  async function handleUpdate(payload: UpdateCoursePayload) {
    if (!course) {
      return;
    }
    const updated = await coursesApi.update(course.id, payload);
    setCourse(updated);
  }

  async function handleAssignStudentGroup(studentId: number, groupId: number | null) {
    if (!course) {
      return;
    }
    await groupsApi.assignStudentGroup(course.id, studentId, groupId);
    await loadManagementData(course.id);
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
              <>
                {managementError && (
                  <div className="alert-error" role="alert">
                    {managementError}
                  </div>
                )}
                <CourseGroupsPanel
                  courseId={course.id}
                  groups={groups}
                  students={students}
                  isLoading={isManagementLoading}
                  onRefresh={() => loadManagementData(course.id)}
                  onAssignGroup={handleAssignStudentGroup}
                />
                <CourseStudentsPanel
                  courseId={course.id}
                  students={students}
                  groups={groups}
                  isLoading={isManagementLoading}
                  onRefresh={() => loadManagementData(course.id)}
                  onAssignGroup={handleAssignStudentGroup}
                />
              </>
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
