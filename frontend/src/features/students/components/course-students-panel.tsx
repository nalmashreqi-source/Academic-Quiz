import { useEffect, useState, type FormEvent } from 'react';
import { coursesApi } from '../../courses/services/courses-api';
import type { EnrolledStudent, GroupSummary } from '../../courses/types/course.types';
import { formatCourseError } from '../../courses/utils/course-error-messages';

interface CourseStudentsPanelProps {
  courseId: number;
  students: EnrolledStudent[];
  groups: GroupSummary[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onAssignGroup: (studentId: number, groupId: number | null) => Promise<void>;
}

export function CourseStudentsPanel({
  courseId,
  students,
  groups,
  isLoading,
  onRefresh,
  onAssignGroup,
}: CourseStudentsPanelProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyStudentId, setBusyStudentId] = useState<number | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<EnrolledStudent | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  useEffect(() => {
    // Reset transient panel state when switching between courses.
    setEmail('');
    setError(null);
    setSuccess(null);
    setPendingRemoval(null);
    setBusyStudentId(null);
  }, [courseId]);

  async function handleEnroll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const enrolled = await coursesApi.enrollStudent(courseId, email.trim());
      setEmail('');
      await onRefresh();
      setSuccess(`تم تسجيل الطالب ${enrolled.fullName} بنجاح.`);
    } catch (err) {
      setError(formatCourseError(err, 'تعذر تسجيل الطالب.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGroupChange(student: EnrolledStudent, rawValue: string) {
    const nextGroupId = rawValue ? Number(rawValue) : null;
    setError(null);
    setSuccess(null);
    setBusyStudentId(student.studentId);
    try {
      await onAssignGroup(student.studentId, nextGroupId);
      setSuccess(
        nextGroupId === null
          ? `تم إزالة ارتباط الطالب ${student.fullName} من المجموعة.`
          : `تم تحديث مجموعة الطالب ${student.fullName} بنجاح.`,
      );
    } catch (err) {
      setError(formatCourseError(err, 'تعذر تحديث مجموعة الطالب.'));
    } finally {
      setBusyStudentId(null);
    }
  }

  async function handleConfirmRemove() {
    if (!pendingRemoval) {
      return;
    }

    setError(null);
    setSuccess(null);
    setIsRemoving(true);
    try {
      await coursesApi.unenrollStudent(courseId, pendingRemoval.studentId);
      const removedName = pendingRemoval.fullName;
      setPendingRemoval(null);
      await onRefresh();
      setSuccess(`تم إزالة الطالب ${removedName} من المقرر.`);
    } catch (err) {
      setError(formatCourseError(err, 'تعذر إزالة الطالب.'));
    } finally {
      setIsRemoving(false);
    }
  }

  return (
    <section className="panel-card" aria-labelledby="students-panel-title">
      <div className="panel-header">
        <div>
          <h2 id="students-panel-title">الطلاب المسجلون ({students.length})</h2>
          <p className="muted-text">أضف طالبًا مسجلًا في النظام باستخدام بريده الإلكتروني.</p>
        </div>
      </div>

      <form className="inline-form" onSubmit={handleEnroll}>
        <input
          type="email"
          dir="ltr"
          placeholder="student@university.edu"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <button className="btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'جارٍ الإضافة...' : 'تسجيل طالب'}
        </button>
      </form>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="alert-success" role="status">
          {success}
        </div>
      )}

      {isLoading ? (
        <p className="muted-text">جارٍ تحميل الطلاب...</p>
      ) : students.length === 0 ? (
        <div className="empty-state">لا يوجد طلاب مسجلون في هذا المقرر بعد.</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>الاسم</th>
                <th>البريد الإلكتروني</th>
                <th>المجموعة</th>
                <th>تاريخ التسجيل</th>
                <th>إجراء</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.enrollmentId}>
                  <td>{student.fullName}</td>
                  <td dir="ltr">{student.email}</td>
                  <td>
                    <select
                      className="compact-select"
                      aria-label={`مجموعة الطالب ${student.fullName}`}
                      value={student.groupId ?? ''}
                      disabled={busyStudentId === student.studentId}
                      onChange={(event) => void handleGroupChange(student, event.target.value)}
                    >
                      <option value="">بدون مجموعة</option>
                      {groups.map((group) => (
                        <option key={group.id} value={group.id}>
                          {group.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>{new Date(student.enrolledAt).toLocaleDateString('ar-EG')}</td>
                  <td>
                    <button
                      className="btn-danger-outline"
                      type="button"
                      onClick={() => setPendingRemoval(student)}
                    >
                      إزالة
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pendingRemoval && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-student-modal-title"
        >
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="remove-student-modal-title">تأكيد إزالة الطالب</h2>
              <button
                className="btn-ghost"
                type="button"
                onClick={() => setPendingRemoval(null)}
                disabled={isRemoving}
                aria-label="إغلاق"
              >
                ✕
              </button>
            </div>
            <p className="muted-text">
              هل أنت متأكد من إزالة الطالب <strong>{pendingRemoval.fullName}</strong> (
              <span dir="ltr">{pendingRemoval.email}</span>) من هذا المقرر؟
            </p>
            <div className="modal-actions">
              <button
                className="btn-danger-outline"
                type="button"
                onClick={() => void handleConfirmRemove()}
                disabled={isRemoving}
              >
                {isRemoving ? 'جارٍ الإزالة...' : 'تأكيد الإزالة'}
              </button>
              <button
                className="btn-secondary"
                type="button"
                onClick={() => setPendingRemoval(null)}
                disabled={isRemoving}
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
