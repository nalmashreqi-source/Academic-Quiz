import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/hooks/use-auth';
import { coursesApi } from '../../courses/services/courses-api';
import { groupsApi } from '../../groups/services/groups-api';
import type { Course, GroupSummary } from '../../courses/types/course.types';
import { ExamShell, ExamError, errorMessage } from '../components/exam-ui';
import { examsApi } from '../services/exams-api';
import type { DraftPayload, EligibleQuestion, ExamQuestion } from '../types/exam.types';

const steps = ['البيانات الأساسية', 'اختيار الأسئلة', 'الوقت والدرجات', 'الإعدادات', 'المراجعة والنشر'];
function toLocalInput(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
const iso = (value: string) => value ? new Date(value).toISOString() : null;

export function ExamEditorPage() {
  const { examId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [draftId, setDraftId] = useState<number | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [eligible, setEligible] = useState<EligibleQuestion[]>([]);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [courseId, setCourseId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('30');
  const [starts, setStarts] = useState('');
  const [ends, setEnds] = useState('');
  const [attempts, setAttempts] = useState('1');
  const [showResults, setShowResults] = useState(false);
  const [step, setStep] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [error, setError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [lookupRevision, setLookupRevision] = useState(0);

  useEffect(() => {
    let canceled = false;
    async function load() {
      setLoading(true); setError(''); setLoadFailed(false);
      try {
        const owned = (await coursesApi.list()).filter(c => c.instructorId === user?.id);
        if (canceled) return;
        setCourses(owned);
        if (examId) {
          if (!/^\d+$/.test(examId)) throw new Error('invalid id');
          const exam = await examsApi.get(Number(examId));
          if (canceled) return;
          if (exam.status !== 'DRAFT') { navigate(`/exams/${exam.id}`, { replace: true }); return; }
          setDraftId(exam.id); setTitle(exam.title); setDescription(exam.description ?? '');
          setCourseId(String(exam.courseId)); setGroupId(exam.groupId === null ? '' : String(exam.groupId));
          setDuration(String(exam.durationMinutes)); setStarts(toLocalInput(exam.startsAt)); setEnds(toLocalInput(exam.endsAt));
          setAttempts(String(exam.maxAttempts)); setShowResults(exam.showResultsImmediately); setQuestions(exam.questions);
        }
      } catch (e) { if (!canceled) { setError(errorMessage(e)); setLoadFailed(true); } }
      finally { if (!canceled) setLoading(false); }
    }
    void load();
    return () => { canceled = true; };
  }, [examId, user?.id, navigate]);

  useEffect(() => {
    let canceled = false;
    setEligible([]); setGroups([]); setLookupError('');
    if (!courseId) { setLookupLoading(false); return; }
    setLookupLoading(true);
    Promise.all([examsApi.questions(Number(courseId)), groupsApi.list(Number(courseId))])
      .then(([bank, courseGroups]) => { if (!canceled) { setEligible(bank); setGroups(courseGroups); } })
      .catch(e => { if (!canceled) setLookupError(errorMessage(e)); })
      .finally(() => { if (!canceled) setLookupLoading(false); });
    return () => { canceled = true; };
  }, [courseId, lookupRevision]);

  const total = questions.reduce((sum, q) => sum + (Number.isFinite(q.points) ? q.points : 0), 0);
  const chosen = new Set(questions.map(q => q.questionId));
  const bank = eligible.filter(q => !search.trim() || q.text.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const invalidQuestions = !lookupLoading && !lookupError && questions.some(q => !eligible.some(b => b.id === q.questionId));
  const validNumber = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max;

  function validate(publishing: boolean) {
    if (!courseId || !title.trim() || title.trim().length > 160 || description.length > 2000) {
      setStep(0); return 'اختاري المقرر وأدخلي عنوانًا صحيحًا (حتى 160 حرفًا) وتعليمات لا تتجاوز 2000 حرف.';
    }
    if (publishing && !questions.length) { setStep(1); return 'لا يمكن نشر اختبار بلا أسئلة.'; }
    if (invalidQuestions || questions.some(q => !validNumber(q.points, 1, 10000))) {
      setStep(1); return 'راجعي صلاحية الأسئلة والدرجات (أعداد صحيحة موجبة حتى 10000).';
    }
    if (!validNumber(Number(duration), 1, 1440)) { setStep(2); return 'مدة الاختبار بين 1 و1440 دقيقة.'; }
    if (!!starts !== !!ends || (publishing && (!starts || !ends))) { setStep(2); return 'حددي تاريخ ووقت البداية والنهاية معًا قبل النشر.'; }
    if (starts && ends && (new Date(ends).getTime() - new Date(starts).getTime()) < Number(duration) * 60000) {
      setStep(2); return 'نافذة الإتاحة أقصر من مدة الاختبار أو التواريخ غير مرتبة.';
    }
    if (publishing && ends && new Date(ends).getTime() <= Date.now()) { setStep(2); return 'يجب أن يكون وقت نهاية الإتاحة في المستقبل.'; }
    if (!validNumber(Number(attempts), 1, 100)) { setStep(3); return 'عدد المحاولات بين 1 و100.'; }
    return '';
  }

  async function save(publishing: boolean) {
    setError(''); setNotice('');
    const validation = validate(publishing);
    if (validation) { setError(validation); return; }
    if (publishing && !window.confirm('بعد النشر لن يمكن تعديل أسئلة الاختبار وإعداداته. هل تريدين نشره؟')) return;
    setBusy(true);
    try {
      const payload: DraftPayload = {
        title: title.trim(), description: description.trim() || null,
        durationMinutes: Number(duration), groupId: groupId ? Number(groupId) : null,
        startsAt: iso(starts), endsAt: iso(ends), maxAttempts: Number(attempts), showResultsImmediately: showResults,
      };
      const saved = draftId ? await examsApi.update(draftId, payload) : await examsApi.create({ ...payload, courseId: Number(courseId) });
      setDraftId(saved.id);
      setNotice('تم حفظ بيانات المسودة. جارٍ حفظ الأسئلة...');
      const updated = await examsApi.replaceQuestions(saved.id, questions.map(q => ({ questionId: q.questionId, points: q.points })));
      if (publishing) {
        setNotice('تم حفظ المسودة. جارٍ نشر الاختبار...');
        const published = await examsApi.publish(updated.id);
        navigate(`/exams/${published.id}`, { replace: true });
      } else { navigate(`/exams/${updated.id}`, { replace: true }); }
    } catch (e) { setError(errorMessage(e)); setNotice('قد تكون بيانات المسودة حُفظت قبل الخطأ. يمكنك إعادة المحاولة دون إنشاء اختبار مكرر.'); }
    finally { setBusy(false); }
  }
  const toggleQuestion = (q: EligibleQuestion) => setQuestions(old => old.some(x => x.questionId === q.id)
    ? old.filter(x => x.questionId !== q.id)
    : old.length < 200 ? [...old, { questionId: q.id, text: q.text, position: old.length + 1, points: q.points }] : old);
  function move(index: number, offset: number) {
    setQuestions(old => { const next = [...old]; const target = index + offset; if (target < 0 || target >= next.length) return old; [next[index], next[target]] = [next[target], next[index]]; return next; });
  }

  return <ExamShell><Link className="ex-back" to="/exams">← العودة إلى الاختبارات</Link>
    <div className="ex-heading"><div><h1>{draftId ? 'تعديل مسودة الاختبار' : 'إنشاء اختبار جديد'}</h1><p>أكملي الخطوات ثم احفظي المسودة أو انشري الاختبار.</p></div><div className="ex-total"><span>إجمالي الدرجات المقترح</span><strong>{total}</strong></div></div>
    {loading ? <p role="status">جارٍ تحميل البيانات...</p> : loadFailed ? <ExamError message={error} /> : <>
      <nav className="ex-steps" aria-label="خطوات إنشاء الاختبار">{steps.map((name, index) => <button key={name} type="button" disabled={busy} onClick={() => {setStep(index); setError('');}} aria-current={step === index ? 'step' : undefined} className={step === index ? 'ex-step-active' : ''}><span>{index + 1}</span><strong>{name}</strong></button>)}</nav>
      <section className="ex-panel ex-editor">
        <h2>{steps[step]}</h2>
        {error && <ExamError message={error} />}
        {notice && <p role="status" className="ex-alert">{notice}</p>}
        <fieldset disabled={busy}>
        {step === 0 && <div className="ex-form-grid"><label className="ex-full">عنوان الاختبار<input value={title} maxLength={160} onChange={e => setTitle(e.target.value)} placeholder="مثال: اختبار منتصف الفصل" required /></label>
          <label>المقرر<select value={courseId} disabled={draftId !== null} onChange={e => { setCourseId(e.target.value); setGroupId(''); setQuestions([]); }} required><option value="">اختاري المقرر</option>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
          <label>المجموعة (اختياري)<select value={groupId} disabled={!courseId || lookupLoading || !!lookupError} onChange={e => setGroupId(e.target.value)}><option value="">جميع طلاب المقرر</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
          {!courses.length && <p className="ex-full">لا توجد مقررات تملكينها. <Link to="/courses">اذهبي إلى المقررات</Link>.</p>}
          {lookupError && <div className="ex-full"><ExamError message={lookupError}/><button className="ex-secondary" onClick={() => setLookupRevision(n => n + 1)}>إعادة تحميل المجموعات والأسئلة</button></div>}
          <label className="ex-full">وصف الاختبار والتعليمات<textarea rows={5} value={description} maxLength={2000} onChange={e => setDescription(e.target.value)} placeholder="تعليمات مهمة للطلاب..." /></label></div>}
        {step === 1 && <div className="ex-two-col">
          <div><h3>الأسئلة المتاحة</h3><input type="search" aria-label="بحث في الأسئلة" value={search} onChange={e => setSearch(e.target.value)} placeholder="ابحثي عن سؤال" />
          {!courseId ? <p>اختاري المقرر أولًا.</p> : lookupLoading ? <p role="status">جارٍ تحميل الأسئلة...</p> : lookupError ? <><ExamError message={lookupError}/><button className="ex-secondary" onClick={() => setLookupRevision(n => n + 1)}>إعادة التحميل</button></> : !bank.length ? <p>لا توجد أسئلة مطابقة وصالحة في بنك أسئلة المقرر. أضيفيها عبر البنك عند توفره.</p> : <div className="ex-bank">{bank.map(q => <label className="ex-question-option" key={q.id}><input type="checkbox" checked={chosen.has(q.id)} disabled={!chosen.has(q.id) && questions.length >= 200} onChange={() => toggleQuestion(q)} /><span>{q.text}<small>{q.points} درجة</small></span></label>)}</div>}</div>
          <div><h3>الأسئلة المختارة ({questions.length})</h3>{invalidQuestions && <ExamError message="بعض الأسئلة المختارة لم تعد صالحة. احذفيها قبل الحفظ."/>}
          {!questions.length && <p>حددي الأسئلة من القائمة.</p>}<ol className="ex-selected">{questions.map((q, i) => <li key={q.questionId}><p>{q.text}</p><div className="ex-question-controls"><label>الدرجة<input type="number" min={1} max={10000} value={q.points || ''} onChange={e => setQuestions(old => old.map(x => x.questionId === q.questionId ? {...x, points: Number(e.target.value)} : x))}/></label><button className="ex-secondary" type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="رفع ترتيب السؤال">↑</button><button className="ex-secondary" type="button" disabled={i === questions.length - 1} onClick={() => move(i, 1)} aria-label="خفض ترتيب السؤال">↓</button><button type="button" className="ex-remove" onClick={() => setQuestions(old => old.filter(x => x.questionId !== q.questionId))}>حذف</button></div></li>)}</ol></div>
        </div>}
        {step === 2 && <div className="ex-form-grid"><label>مدة الاختبار بالدقائق<input type="number" min={1} max={1440} value={duration} onChange={e => setDuration(e.target.value)}/></label><div className="ex-readout"><span>عدد الأسئلة</span><strong>{questions.length}</strong><span>إجمالي الدرجات المقترح: {total}</span></div><label>بداية الإتاحة<input type="datetime-local" value={starts} onChange={e => setStarts(e.target.value)}/></label><label>نهاية الإتاحة<input type="datetime-local" value={ends} onChange={e => setEnds(e.target.value)}/></label><p className="ex-full">الأوقات حسب المنطقة الزمنية لجهازك. تحفظ على الخادم بتوقيت موحد. يمكن حفظ المسودة دون موعد، لكن النشر يتطلب موعدًا صالحًا.</p></div>}
        {step === 3 && <div className="ex-form-grid"><label>عدد المحاولات المسموح بها<input type="number" min={1} max={100} value={attempts} onChange={e => setAttempts(e.target.value)}/></label><label className="ex-check"><input type="checkbox" checked={showResults} onChange={e => setShowResults(e.target.checked)}/>إظهار النتائج فورًا (حسب سياسة موديول المحاولات)</label><div className="ex-alert ex-full"><strong>إعدادات متقدمة بانتظار اعتماد قاعدة البيانات</strong><p>عرض سؤال واحد، الرجوع للسؤال السابق، خلط الأسئلة والخيارات، منع النسخ وتتبع فقدان التركيز: لا توجد حقول حفظ معتمدة لها في المخطط الحالي؛ لن نعرض مفاتيح شكلية غير متصلة.</p></div></div>}
        {step === 4 && <div className="ex-review"><dl className="ex-dl"><div><dt>العنوان</dt><dd>{title || 'غير محدد'}</dd></div><div><dt>المقرر</dt><dd>{courses.find(c => String(c.id) === courseId)?.title ?? 'غير محدد'}</dd></div><div><dt>المجموعة</dt><dd>{groups.find(g => String(g.id) === groupId)?.name ?? 'جميع الطلاب'}</dd></div><div><dt>عدد الأسئلة</dt><dd>{questions.length}</dd></div><div><dt>الدرجة المقترحة</dt><dd>{total}</dd></div><div><dt>المدة</dt><dd>{duration} دقيقة</dd></div><div><dt>البداية</dt><dd>{starts || 'غير محدد'}</dd></div><div><dt>النهاية</dt><dd>{ends || 'غير محدد'}</dd></div></dl><p>يتحقق الخادم من الأسئلة والموعد والملكية مجددًا قبل إصدار رمز الانضمام.</p></div>}
        </fieldset>
        <div className="ex-editor-footer"><button className="ex-secondary" disabled={busy} onClick={() => void save(false)}>{busy ? 'جارٍ الحفظ...' : 'حفظ المسودة'}</button><div><button className="ex-secondary" disabled={step === 0 || busy} onClick={() => {setStep(n => n - 1); setError('');}}>السابق</button>{step < steps.length - 1 ? <button className="ex-primary" disabled={busy} onClick={() => {setStep(n => n + 1); setError('');}}>التالي</button> : <button className="ex-primary" disabled={busy} onClick={() => void save(true)}>نشر الاختبار</button>}</div></div>
      </section>
    </>}
  </ExamShell>;
}
