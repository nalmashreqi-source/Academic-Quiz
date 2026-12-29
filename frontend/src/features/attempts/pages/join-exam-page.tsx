import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { attemptsApi } from '../services/attempts-api';
import type { ExamSummaryForStudent } from '../types/attempt.types';

const UNAVAILABLE_REASONS_AR: Record<string, string> = {
  'Exam has not started yet': 'لم يبدأ وقت الاختبار بعد',
  'Exam time window has ended': 'انتهت الفترة الزمنية المحددة للاختبار',
  'Maximum number of attempts reached': 'لقد استنفدت الحد الأقصى لعدد المحاولات المسموحة',
};

export function JoinExamPage() {
  const navigate = useNavigate();
  const [exams, setExams] = useState<ExamSummaryForStudent[]>([]);
  const [selectedExam, setSelectedExam] = useState<ExamSummaryForStudent | null>(null);
  const [examCode, setExamCode] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [joining, setJoining] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadExams() {
      try {
        setLoadingList(true);
        const data = await attemptsApi.listAvailableExams();
        if (active) {
          setExams(data);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : 'تعذر تحميل الاختبارات المتاحة');
        }
      } finally {
        if (active) {
          setLoadingList(false);
        }
      }
    }
    void loadExams();
    return () => {
      active = false;
    };
  }, []);

  async function handleJoinByCode(event: FormEvent) {
    event.preventDefault();
    if (!examCode.trim()) {
      setErrorMessage('يرجى إدخال رمز الاختبار أولاً');
      return;
    }

    try {
      setJoining(true);
      setErrorMessage(null);
      const exam = await attemptsApi.joinExam({ code: examCode.trim() });
      setSelectedExam(exam);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'رمز الاختبار غير صحيح أو غير متاح لك',
      );
    } finally {
      setJoining(false);
    }
  }

  async function handleSelectExam(examId: number) {
    try {
      setJoining(true);
      setErrorMessage(null);
      const exam = await attemptsApi.getExamInstructions(examId);
      setSelectedExam(exam);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر تحميل تعليمات الاختبار');
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="app-shell" dir="rtl">
      <AppHeader />

      <main className="page-container" style={{ maxWidth: '1000px', margin: '0 auto', padding: '1.5rem' }}>
        <section className="card" style={{ marginBottom: '1.5rem' }}>
          <h1 style={{ marginBottom: '0.5rem' }}>الانضمام إلى اختبار (منصة فاهم)</h1>
          <p className="muted" style={{ marginBottom: '1rem' }}>
            أدخل رمز الاختبار المقدم من أستاذ المقرر أو اختر اختبارًا من القائمة المتاحة أدناه لقراءة التعليمات قبل البدء.
          </p>

          <form onSubmit={handleJoinByCode} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={examCode}
              onChange={(e) => setExamCode(e.target.value)}
              placeholder="أدخل رمز الاختبار (مثال: CS301-MID)"
              className="form-input"
              style={{ flex: '1', minWidth: '240px' }}
              disabled={joining}
            />
            <button type="submit" className="btn-primary" disabled={joining}>
              {joining ? 'جاري البحث...' : 'بحث برمز الاختبار'}
            </button>
          </form>

          {errorMessage && (
            <div className="alert-error" role="alert" style={{ marginTop: '1rem' }}>
              {errorMessage}
            </div>
          )}
        </section>

        {selectedExam && (
          <section
            className="card"
            style={{
              marginBottom: '1.5rem',
              border: '2px solid var(--primary, #2563eb)',
              backgroundColor: 'var(--surface, #f8fafc)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h2>تعليمات الاختبار: {selectedExam.title}</h2>
              <button type="button" className="btn-secondary" onClick={() => setSelectedExam(null)}>
                إغلاق
              </button>
            </div>

            <p className="muted" style={{ marginBottom: '1rem' }}>
              المقرر: <strong>{selectedExam.courseCode} - {selectedExam.courseTitle}</strong>
            </p>

            {selectedExam.description && (
              <p style={{ marginBottom: '1rem', lineHeight: 1.6 }}>{selectedExam.description}</p>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '0.75rem',
                marginBottom: '1rem',
              }}
            >
              <div className="card">
                <span className="muted">مدة الاختبار</span>
                <strong>{selectedExam.durationMinutes} دقيقة</strong>
              </div>
              <div className="card">
                <span className="muted">عدد الأسئلة</span>
                <strong>{selectedExam.questionCount} سؤال</strong>
              </div>
              <div className="card">
                <span className="muted">الدرجة الكلية</span>
                <strong>{selectedExam.totalPoints} درجة</strong>
              </div>
              <div className="card">
                <span className="muted">المحاولات</span>
                <strong>{selectedExam.attemptsUsed} / {selectedExam.maxAttempts}</strong>
              </div>
            </div>

            <ul style={{ marginBottom: '1.25rem', paddingRight: '1.25rem', lineHeight: 1.8 }}>
              <li>يبدأ احتساب المؤقت الزمني فور الضغط على زر <strong>بدء المحاولة</strong> ولا يمكن إيقافه.</li>
              <li>يتم حفظ إجاباتك تلقائيًا على الخادم عند اختيار كل إجابة.</li>
              <li>عند انتهاء الوقت المحدد سيتم تسليم محاولتك تلقائيًا.</li>
              <li>
                سياسة عرض النتيجة:{' '}
                <strong>
                  {selectedExam.showResultsImmediately
                    ? 'تظهر النتيجة فور تسليم المحاولة'
                    : 'تظهر النتيجة بعد اعتماد ونشر الأستاذ لها'}
                </strong>
              </li>
            </ul>

            {selectedExam.canStart ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => navigate(`/exams/${selectedExam.id}/take`)}
              >
                {selectedExam.activeAttemptId ? 'متابعة المحاولة الجارية' : 'بدء المحاولة الآن'}
              </button>
            ) : (
              <div className="alert-error">
                لا يمكن بدء المحاولة:{' '}
                {(selectedExam.unavailableReason &&
                  UNAVAILABLE_REASONS_AR[selectedExam.unavailableReason]) ||
                  selectedExam.unavailableReason ||
                  'غير متاح حاليًا'}
              </div>
            )}
          </section>
        )}

        <section className="card">
          <h2 style={{ marginBottom: '1rem' }}>الاختبارات المنشورة في مقرراتك</h2>

          {loadingList ? (
            <p className="muted">جاري تحميل الاختبارات...</p>
          ) : exams.length === 0 ? (
            <p className="muted">لا توجد اختبارات منشورة في مقرراتك حاليًا.</p>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {exams.map((exam) => (
                <div
                  key={exam.id}
                  className="card"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <span className="role-badge">{exam.courseCode}</span>
                    <h3 style={{ margin: '0.35rem 0' }}>{exam.title}</h3>
                    <p className="muted" style={{ fontSize: '0.9rem' }}>
                      المدة: {exam.durationMinutes} دقيقة • الأسئلة: {exam.questionCount} • الدرجة: {exam.totalPoints} • المحاولات: {exam.attemptsUsed}/{exam.maxAttempts}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => void handleSelectExam(exam.id)}
                    disabled={joining}
                  >
                    عرض التعليمات
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
