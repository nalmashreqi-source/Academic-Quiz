import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../../../services/api/api-client';
import { coursesApi } from '../../courses/services/courses-api';
import type { EnrolledStudent } from '../../courses/types/course.types';

interface CourseStudentsPanelProps {
  courseId: number;
}

export function CourseStudentsPanel({ courseId }: CourseStudentsPanelProps) {
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadStudents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await coursesApi.listStudents(courseId);
      setStudents(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر تحميل قائمة الطلاب.');
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  async function handleEnroll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const enrolled = await coursesApi.enrollStudent(courseId, email.trim());
      setStudents((prev) => [enrolled, ...prev]);
      setEmail('');
      setSuccess(`تم تسجيل الطالب ${enrolled.fullName} بنجاح.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر تسجيل الطالب.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemove(studentId: number, fullName: string) {
    setError(null);
    setSuccess(null);
    try {
      await coursesApi.unenrollStudent(courseId, studentId);
      setStudents((prev) => prev.filter((item) => item.studentId !== studentId));
      setSuccess(`تم إزالة الطالب ${fullName} من المقرر.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر إزالة الطالب.');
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
                <th>تاريخ التسجيل</th>
                <th>إجراء</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.enrollmentId}>
                  <td>{student.fullName}</td>
                  <td dir="ltr">{student.email}</td>
                  <td>{new Date(student.enrolledAt).toLocaleDateString('ar-EG')}</td>
                  <td>
                    <button
                      className="btn-danger-outline"
                      type="button"
                      onClick={() => void handleRemove(student.studentId, student.fullName)}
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
    </section>
  );
}
