import { useEffect, useState } from 'react';
import type {
  CreateGroupPayload,
  EnrolledStudent,
  GroupSummary,
  UpdateGroupPayload,
} from '../../courses/types/course.types';
import { formatCourseError } from '../../courses/utils/course-error-messages';
import { groupsApi } from '../services/groups-api';
import { GroupFormModal } from './group-form-modal';

interface CourseGroupsPanelProps {
  courseId: number;
  groups: GroupSummary[];
  students: EnrolledStudent[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onAssignGroup: (studentId: number, groupId: number | null) => Promise<void>;
}

export function CourseGroupsPanel({
  courseId,
  groups,
  students,
  isLoading,
  onRefresh,
  onAssignGroup,
}: CourseGroupsPanelProps) {
  const [modalGroup, setModalGroup] = useState<GroupSummary | null | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<GroupSummary | null>(null);
  const [selectedStudentByGroup, setSelectedStudentByGroup] = useState<Record<number, string>>({});
  const [busyStudentId, setBusyStudentId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setModalGroup(undefined);
    setPendingDelete(null);
    setSelectedStudentByGroup({});
    setError(null);
    setSuccess(null);
  }, [courseId]);

  async function handleSaveGroup(payload: CreateGroupPayload | UpdateGroupPayload) {
    setError(null);
    setSuccess(null);
    if (modalGroup) {
      const updated = await groupsApi.update(courseId, modalGroup.id, payload);
      setSuccess(`تم تحديث المجموعة "${updated.name}" بنجاح.`);
    } else {
      const created = await groupsApi.create(courseId, payload as CreateGroupPayload);
      setSuccess(`تم إنشاء المجموعة "${created.name}" بنجاح.`);
    }
    await onRefresh();
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) {
      return;
    }

    setError(null);
    setSuccess(null);
    setIsDeleting(true);
    try {
      await groupsApi.remove(courseId, pendingDelete.id);
      setSuccess(`تم حذف المجموعة "${pendingDelete.name}" بنجاح.`);
      setPendingDelete(null);
      await onRefresh();
    } catch (err) {
      setError(formatCourseError(err, 'تعذر حذف المجموعة.'));
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleQuickAssign(groupId: number) {
    const rawStudentId = selectedStudentByGroup[groupId];
    if (!rawStudentId) {
      return;
    }
    const studentId = Number(rawStudentId);
    setError(null);
    setSuccess(null);
    setBusyStudentId(studentId);
    try {
      await onAssignGroup(studentId, groupId);
      setSelectedStudentByGroup((prev) => ({ ...prev, [groupId]: '' }));
      setSuccess('تم إسناد الطالب إلى المجموعة بنجاح.');
    } catch (err) {
      setError(formatCourseError(err, 'تعذر إسناد الطالب للمجموعة.'));
    } finally {
      setBusyStudentId(null);
    }
  }

  async function handleUnassign(studentId: number, fullName: string) {
    setError(null);
    setSuccess(null);
    setBusyStudentId(studentId);
    try {
      await onAssignGroup(studentId, null);
      setSuccess(`تم إزالة ارتباط الطالب ${fullName} من المجموعة.`);
    } catch (err) {
      setError(formatCourseError(err, 'تعذر إزالة ارتباط الطالب.'));
    } finally {
      setBusyStudentId(null);
    }
  }

  return (
    <section className="panel-card" aria-labelledby="groups-panel-title">
      <div className="page-header-row">
        <div>
          <h2 id="groups-panel-title">المجموعات ({groups.length})</h2>
          <p className="muted-text">
            نظّم الطلاب في مجموعات داخل المقرر (ينتمي الطالب لمجموعة واحدة كحد أقصى في المقرر).
          </p>
        </div>
        <button className="btn-primary" type="button" onClick={() => setModalGroup(null)}>
          + مجموعة جديدة
        </button>
      </div>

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
        <p className="muted-text">جارٍ تحميل المجموعات...</p>
      ) : groups.length === 0 ? (
        <div className="empty-state">
          لا توجد مجموعات لهذا المقرر بعد. اضغط على "مجموعة جديدة" للبدء.
        </div>
      ) : (
        <div className="modules-grid" aria-label="قائمة المجموعات">
          {groups.map((group) => {
            const members = students.filter((student) => student.groupId === group.id);
            const candidates = students.filter((student) => student.groupId !== group.id);
            const hasDependencies = group.studentsCount > 0 || group.examsCount > 0;

            return (
              <article key={group.id} className="module-card course-card">
                <div className="page-header-row">
                  <span className="status-chip">{group.name}</span>
                  <span className="muted-text">
                    {group.studentsCount} طالب · {group.examsCount} اختبار
                  </span>
                </div>

                <p>{group.description || 'لا يوجد وصف مضاف لهذه المجموعة.'}</p>

                {members.length === 0 ? (
                  <p className="muted-text">لا يوجد طلاب مسندون إلى هذه المجموعة بعد.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>الطالب</th>
                          <th>إجراء</th>
                        </tr>
                      </thead>
                      <tbody>
                        {members.map((member) => (
                          <tr key={member.studentId}>
                            <td>
                              {member.fullName}
                              <div className="muted-text" dir="ltr">
                                {member.email}
                              </div>
                            </td>
                            <td>
                              <button
                                className="btn-danger-outline btn-sm"
                                type="button"
                                disabled={busyStudentId === member.studentId}
                                onClick={() => void handleUnassign(member.studentId, member.fullName)}
                              >
                                إزالة من المجموعة
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {candidates.length > 0 && (
                  <div className="inline-form">
                    <select
                      className="compact-select"
                      aria-label={`إسناد أو نقل طالب إلى ${group.name}`}
                      value={selectedStudentByGroup[group.id] ?? ''}
                      onChange={(event) =>
                        setSelectedStudentByGroup((prev) => ({
                          ...prev,
                          [group.id]: event.target.value,
                        }))
                      }
                    >
                      <option value="">اختر طالبًا لإسناده أو نقله...</option>
                      {candidates.map((student) => (
                        <option key={student.studentId} value={student.studentId}>
                          {student.fullName}
                          {student.groupName ? ` (${student.groupName})` : ' (بدون مجموعة)'}
                        </option>
                      ))}
                    </select>
                    <button
                      className="btn-secondary btn-sm"
                      type="button"
                      disabled={
                        !selectedStudentByGroup[group.id] ||
                        busyStudentId === Number(selectedStudentByGroup[group.id])
                      }
                      onClick={() => void handleQuickAssign(group.id)}
                    >
                      إسناد / نقل
                    </button>
                  </div>
                )}

                <div className="card-actions">
                  <button
                    className="btn-secondary btn-sm"
                    type="button"
                    onClick={() => setModalGroup(group)}
                  >
                    تعديل
                  </button>
                  <button
                    className="btn-danger-outline btn-sm"
                    type="button"
                    onClick={() => setPendingDelete(group)}
                    title={
                      hasDependencies
                        ? 'لا يمكن حذف المجموعة قبل إزالة الطلاب والاختبارات المرتبطة بها'
                        : undefined
                    }
                  >
                    حذف
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalGroup !== undefined && (
        <GroupFormModal
          initialGroup={modalGroup}
          onClose={() => setModalGroup(undefined)}
          onSubmit={handleSaveGroup}
        />
      )}

      {pendingDelete && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-group-modal-title"
        >
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="delete-group-modal-title">تأكيد حذف المجموعة</h2>
              <button
                className="btn-ghost"
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={isDeleting}
                aria-label="إغلاق"
              >
                ✕
              </button>
            </div>
            {pendingDelete.studentsCount > 0 || pendingDelete.examsCount > 0 ? (
              <div className="alert-error" role="alert">
                لا يمكن حذف المجموعة <strong>{pendingDelete.name}</strong> لأنها مرتبطة بـ{' '}
                {pendingDelete.studentsCount} طالبًا و{pendingDelete.examsCount} اختبارًا. يرجى نقل
                أو إزالة الارتباطات أولًا.
              </div>
            ) : (
              <p className="muted-text">
                هل أنت متأكد من حذف المجموعة <strong>{pendingDelete.name}</strong> نهائيًا؟
              </p>
            )}
            <div className="modal-actions">
              <button
                className="btn-danger-outline"
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={
                  isDeleting || pendingDelete.studentsCount > 0 || pendingDelete.examsCount > 0
                }
              >
                {isDeleting ? 'جارٍ الحذف...' : 'تأكيد الحذف'}
              </button>
              <button
                className="btn-secondary"
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={isDeleting}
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
