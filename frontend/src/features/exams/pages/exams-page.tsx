import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExamShell, ExamStatusBadge, ExamError, errorMessage, formatExamDate, STATUS_LABELS } from '../components/exam-ui';
import { examsApi } from '../services/exams-api';
import type { Exam, ExamDisplayStatus } from '../types/exam.types';

const statuses = Object.keys(STATUS_LABELS) as ExamDisplayStatus[];

export function ExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [course, setCourse] = useState('');
  const [status, setStatus] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setExams(await examsApi.list()); }
    catch (e) { setError(errorMessage(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const courses = useMemo(() => [...new Map(exams.map(e => [e.courseId, e.courseTitle])).entries()], [exams]);
  const filtered = exams.filter(e => (!course || String(e.courseId) === course) &&
    (!status || e.displayStatus === status) &&
    (!search.trim() || `${e.title} ${e.courseTitle} ${e.code ?? ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())));

  return <ExamShell>
    <div className="ex-heading"><div><p className="ex-overline">الاختبارات الأكاديمية</p><h1>إدارة الاختبارات</h1><p>أنشئ اختبارات المقررات، أضف الأسئلة وجدول النشر.</p></div><Link className="ex-primary" to="/exams/new">+ إنشاء اختبار</Link></div>
    {!loading && !error && <div className="ex-stats">
      {statuses.map(s => <button type="button" className={`ex-stat ${status === s ? 'ex-stat-active' : ''}`} key={s} onClick={() => setStatus(old => old === s ? '' : s)} aria-pressed={status === s}><span>{STATUS_LABELS[s]}</span><strong>{exams.filter(e => e.displayStatus === s).length}</strong></button>)}
    </div>}
    <div className="ex-panel">
      <div className="ex-toolbar"><label>بحث<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="اسم الاختبار أو المقرر" /></label>
        <label>المقرر<select value={course} onChange={e => setCourse(e.target.value)}><option value="">جميع المقررات</option>{courses.map(([id, title]) => <option value={id} key={id}>{title}</option>)}</select></label>
        <label>الحالة<select value={status} onChange={e => setStatus(e.target.value)}><option value="">جميع الحالات</option>{statuses.map(s => <option value={s} key={s}>{STATUS_LABELS[s]}</option>)}</select></label>
        <button className="ex-secondary" onClick={() => void load()} disabled={loading}>تحديث</button>
      </div>
      {error && <ExamError message={error} />}
      {loading ? <p className="ex-empty" role="status">جارٍ تحميل الاختبارات...</p> : error ? null : !filtered.length ? <div className="ex-empty"><h2>{exams.length ? 'لا توجد نتائج مطابقة' : 'لا توجد اختبارات بعد'}</h2><p>{exams.length ? 'جرّب تغيير البحث أو التصفية.' : 'أنشئ أول اختبار لمقررك واحفظه كمسودة.'}</p>{!exams.length && <Link className="ex-primary" to="/exams/new">إنشاء اختبار</Link>}</div> :
      <div className="ex-table-wrap"><table className="ex-table"><thead><tr><th>الاختبار</th><th>المقرر</th><th>المدة</th><th>الدرجة</th><th>الإتاحة</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>
      {filtered.map(e => <tr key={e.id}><td><strong>{e.title}</strong><small>{e.questions.length} سؤال</small></td><td>{e.courseTitle}</td><td>{e.durationMinutes} د</td><td>{e.totalPoints}</td><td>{formatExamDate(e.startsAt)}</td><td><ExamStatusBadge status={e.displayStatus}/></td><td><Link className="ex-action" to={e.status === 'DRAFT' ? `/exams/${e.id}/edit` : `/exams/${e.id}`}>{e.status === 'DRAFT' ? 'تعديل' : 'عرض'}</Link></td></tr>)}
      </tbody></table></div>}
    </div>
  </ExamShell>;
}
