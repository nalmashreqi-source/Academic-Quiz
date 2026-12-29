import { useState, type FormEvent } from 'react';
import { formatCourseError } from '../../courses/utils/course-error-messages';
import type {
  CreateGroupPayload,
  Group,
  UpdateGroupPayload,
} from '../../courses/types/course.types';

interface GroupFormModalProps {
  initialGroup?: Group | null;
  onClose: () => void;
  onSubmit: (payload: CreateGroupPayload | UpdateGroupPayload) => Promise<void>;
}

export function GroupFormModal({ initialGroup, onClose, onSubmit }: GroupFormModalProps) {
  const isEditing = Boolean(initialGroup);

  const [name, setName] = useState(initialGroup?.name ?? '');
  const [description, setDescription] = useState(initialGroup?.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const trimmedDescription = description.trim();
      await onSubmit({
        name: name.trim(),
        // Send explicit null when clearing an existing description during edit.
        description: trimmedDescription || (isEditing ? null : undefined),
      });
      onClose();
    } catch (err) {
      setError(formatCourseError(err, 'تعذر حفظ بيانات المجموعة.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-modal-title"
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="group-modal-title">{isEditing ? 'تعديل المجموعة' : 'إنشاء مجموعة جديدة'}</h2>
          <button className="btn-ghost" type="button" onClick={onClose} aria-label="إغلاق">
            ✕
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && (
            <div className="alert-error" role="alert">
              {error}
            </div>
          )}

          <label className="field">
            <span>اسم المجموعة</span>
            <input
              type="text"
              placeholder="مثال: الشعبة أ"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={120}
              required
            />
          </label>

          <label className="field">
            <span>الوصف (اختياري)</span>
            <textarea
              rows={3}
              placeholder="ملاحظات مختصرة عن المجموعة أو موعدها"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={1000}
            />
          </label>

          <div className="modal-actions">
            <button className="btn-primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'جارٍ الحفظ...' : isEditing ? 'حفظ التعديلات' : 'إنشاء المجموعة'}
            </button>
            <button className="btn-secondary" type="button" onClick={onClose}>
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
