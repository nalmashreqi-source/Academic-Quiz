import { useState, type FormEvent } from 'react';
import { formatCourseError } from '../utils/course-error-messages';
import type { Course, CreateCoursePayload, UpdateCoursePayload } from '../types/course.types';

interface CourseFormModalProps {
  initialCourse?: Course | null;
  onClose: () => void;
  onSubmit: (payload: CreateCoursePayload | UpdateCoursePayload) => Promise<void>;
}

export function CourseFormModal({ initialCourse, onClose, onSubmit }: CourseFormModalProps) {
  const isEditing = Boolean(initialCourse);

  const [code, setCode] = useState(initialCourse?.code ?? '');
  const [title, setTitle] = useState(initialCourse?.title ?? '');
  const [description, setDescription] = useState(initialCourse?.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const trimmedDescription = description.trim();
      await onSubmit({
        code: code.trim(),
        title: title.trim(),
        // Send explicit null when clearing an existing description during edit.
        description: trimmedDescription || (isEditing ? null : undefined),
      });
      onClose();
    } catch (err) {
      setError(formatCourseError(err, 'تعذر حفظ بيانات المقرر.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="course-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="course-modal-title">{isEditing ? 'تعديل المقرر' : 'إنشاء مقرر جديد'}</h2>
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
            <span>رمز المقرر</span>
            <input
              type="text"
              dir="ltr"
              placeholder="CS301"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              minLength={2}
              maxLength={32}
              required
            />
          </label>

          <label className="field">
            <span>اسم المقرر</span>
            <input
              type="text"
              placeholder="هندسة البرمجيات 2"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              minLength={2}
              maxLength={160}
              required
            />
          </label>

          <label className="field">
            <span>الوصف (اختياري)</span>
            <textarea
              rows={3}
              placeholder="نبذة مختصرة عن أهداف ومحتوى المقرر"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={1000}
            />
          </label>

          <div className="modal-actions">
            <button className="btn-primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'جارٍ الحفظ...' : isEditing ? 'حفظ التعديلات' : 'إنشاء المقرر'}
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
