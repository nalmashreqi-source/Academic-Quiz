import { useState, type FormEvent } from 'react';
import type { Question, QuestionChoice, QuestionPayload } from '../types/question.types';

interface Props { courseId: number; initialQuestion: Question | null; onClose: () => void; onSubmit: (payload: QuestionPayload) => Promise<void>; }
const defaultChoices = (): QuestionChoice[] => [{ text: '', isCorrect: true, position: 1 }, { text: '', isCorrect: false, position: 2 }];

export function QuestionFormModal({ courseId, initialQuestion, onClose, onSubmit }: Props) {
  const [text, setText] = useState(initialQuestion?.text ?? ''); const [points, setPoints] = useState(String(initialQuestion?.points ?? 1));
  const [choices, setChoices] = useState<QuestionChoice[]>(initialQuestion?.choices ?? defaultChoices()); const [error, setError] = useState<string | null>(null); const [isSaving, setIsSaving] = useState(false);
  function updateChoice(index: number, value: string) { setChoices((current) => current.map((choice, choiceIndex) => choiceIndex === index ? { ...choice, text: value } : choice)); }
  function addChoice() { setChoices((current) => [...current, { text: '', isCorrect: false, position: current.length + 1 }]); }
  function removeChoice(index: number) { if (choices.length <= 2) return; setChoices((current) => current.filter((_, choiceIndex) => choiceIndex !== index).map((choice, choiceIndex) => ({ ...choice, position: choiceIndex + 1 }))); }
  async function handleSubmit(event: FormEvent) {
    event.preventDefault(); setError(null);
    if (!text.trim() || choices.some((choice) => !choice.text.trim()) || choices.filter((choice) => choice.isCorrect).length !== 1) { setError('أدخل نص السؤال وجميع الخيارات وحدد إجابة صحيحة واحدة.'); return; }
    setIsSaving(true); try { await onSubmit({ courseId, text: text.trim(), points: Number(points), choices }); onClose(); } catch (err) { setError(err instanceof Error ? err.message : 'تعذر حفظ السؤال.'); } finally { setIsSaving(false); }
  }
  return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="question-form-title"><div className="modal-card question-form-modal">
    <div className="modal-header"><h2 id="question-form-title">{initialQuestion ? 'تعديل السؤال' : 'إضافة سؤال جديد'}</h2><button className="btn-ghost" type="button" onClick={onClose} disabled={isSaving} aria-label="إغلاق">✕</button></div>
    {error && <div className="alert-error" role="alert">{error}</div>}
    <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}><label className="field">نص السؤال<textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} maxLength={5000} required /></label>
      <label className="field">الدرجة<input type="number" min="1" value={points} onChange={(event) => setPoints(event.target.value)} required /></label>
      <div className="question-choices-form"><div className="page-header-row"><strong>الخيارات والإجابة الصحيحة</strong><span className="muted-text">حدد خيارًا واحدًا فقط</span></div>
        {choices.map((choice, index) => <div className="question-choice-row" key={choice.position}><input type="radio" name="correct-choice" checked={choice.isCorrect} onChange={() => setChoices((current) => current.map((item, itemIndex) => ({ ...item, isCorrect: itemIndex === index })))} aria-label={`جعل الخيار ${index + 1} صحيحًا`} /><input value={choice.text} onChange={(event) => updateChoice(index, event.target.value)} placeholder={`الخيار ${index + 1}`} maxLength={1000} required /><button className="btn-danger-outline btn-sm" type="button" onClick={() => removeChoice(index)} disabled={choices.length <= 2}>حذف</button></div>)}
        <button className="btn-secondary btn-sm" type="button" onClick={addChoice}>+ إضافة خيار</button></div>
      <div className="modal-actions"><button className="btn-primary" type="submit" disabled={isSaving}>{isSaving ? 'جارٍ الحفظ...' : 'حفظ السؤال'}</button><button className="btn-secondary" type="button" onClick={onClose} disabled={isSaving}>إلغاء</button></div>
    </form></div></div>;
}
