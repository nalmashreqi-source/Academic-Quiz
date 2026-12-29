import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExamShell, ExamError, ExamStatusBadge, errorMessage, formatExamDate } from '../components/exam-ui';
import { examsApi } from '../services/exams-api';
import type { Exam } from '../types/exam.types';

export function ExamDetailsPage() {
  const { examId } = useParams();
  const [exam, setExam] = useState<Exam | null>(null);
  const [error, setError] = useState('');
  const [copy, setCopy] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let canceled = false;
    setLoading(true); setError(''); setExam(null);
    if (!examId || !/^\d+$/.test(examId)) { setError('معرف الاختبار غير صالح.'); setLoading(false); return; }
    examsApi.get(Number(examId)).then(data => { if (!canceled) setExam(data); }).catch(e => { if (!canceled) setError(errorMessage(e)); }).finally(() => { if (!canceled) setLoading(false); });
    return () => { canceled = true; };
  }, [examId]);

  return <ExamShell><Link className="ex-back" to="/exams">← العودة إلى الاختبارات</Link>
    {loading && <p role="status">جارٍ تحميل تفاصيل الاختبار...</p>}{error && <ExamError message={error} />}
    {exam && <>
      <div className="ex-heading"><div><h1>{exam.title}</h1><p>{exam.courseTitle} {exam.groupName ? ` • ${exam.groupName}` : ''}</p></div><ExamStatusBadge status={exam.displayStatus} /></div>
      <div className="ex-detail-grid">
        <div className="ex-panel"><h2>تفاصيل الاختبار</h2><dl className="ex-dl"><div><dt>المدة</dt><dd>{exam.durationMinutes} دقيقة</dd></div><div><dt>الدرجة</dt><dd>{exam.totalPoints}</dd></div><div><dt>بداية الإتاحة</dt><dd>{formatExamDate(exam.startsAt)}</dd></div><div><dt>نهاية الإتاحة</dt><dd>{formatExamDate(exam.endsAt)}</dd></div><div><dt>عدد المحاولات</dt><dd>{exam.maxAttempts}</dd></div><div><dt>إظهار النتائج فورًا</dt><dd>{exam.showResultsImmediately ? 'نعم' : 'لا'}</dd></div></dl><h3>التعليمات</h3><p className="ex-pre">{exam.description || 'لا توجد تعليمات إضافية.'}</p></div>
        <div className="ex-panel"><h2>رمز الانضمام</h2>{exam.code && exam.status !== 'DRAFT' ? <><div className="ex-code" dir="ltr">{exam.code}</div><button className="ex-primary" onClick={async () => { try { await navigator.clipboard.writeText(exam.code ?? ''); setCopy('تم نسخ الرمز.'); } catch { setCopy('النسخ التلقائي غير متاح؛ حدّد الرمز وانسخه يدويًا.'); } }}>نسخ الرمز</button><p role="status">{copy}</p><p>الرمز لا يلغي شروط التسجيل والمجموعة والوقت.</p></> : <><p>يتم إنشاء الرمز بعد النشر.</p>{exam.status === 'DRAFT' && <Link className="ex-primary" to={`/exams/${exam.id}/edit`}>متابعة تعديل المسودة</Link>}</>}</div>
      </div>
      <section className="ex-panel"><h2>الأسئلة ({exam.questions.length})</h2>{exam.questions.length ? <ol className="ex-question-detail">{exam.questions.map(q => <li key={q.questionId}><span>{q.text}</span><strong>{q.points} درجة</strong></li>)}</ol> : <p>لم تُضف أسئلة بعد.</p>}</section>
    </>}
  </ExamShell>;
}
