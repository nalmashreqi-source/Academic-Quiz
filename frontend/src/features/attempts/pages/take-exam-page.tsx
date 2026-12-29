import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { attemptsApi, type SubmitAttemptResponse } from '../services/attempts-api';
import type { AttemptSession } from '../types/attempt.types';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function TakeExamPage() {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<AttemptSession | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<SubmitAttemptResponse | null>(null);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    const parsedExamId = Number(examId);
    if (!Number.isInteger(parsedExamId) || parsedExamId <= 0) {
      setErrorMessage('معرف الاختبار غير صالح');
      setLoading(false);
      return;
    }

    let active = true;
    async function initAttempt() {
      try {
        setLoading(true);
        setErrorMessage(null);
        const data = await attemptsApi.startAttempt(parsedExamId);
        if (!active) {
          return;
        }
        setSession(data);
        setRemainingSeconds(data.remainingSeconds);

        const initialAnswers: Record<number, number> = {};
        for (const q of data.questions) {
          if (q.selectedChoiceId !== null) {
            initialAnswers[q.questionId] = q.selectedChoiceId;
          }
        }
        setSelectedAnswers(initialAnswers);
      } catch (err) {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : 'تعذر بدء أو استئناف محاولة الاختبار',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initAttempt();
    return () => {
      active = false;
    };
  }, [examId]);

  const handleSubmitAttempt = useCallback(async () => {
    if (!session || submitting || submissionResult) {
      return;
    }

    try {
      setSubmitting(true);
      setConfirmOpen(false);
      setErrorMessage(null);
      const res = await attemptsApi.submitAttempt(session.attempt.id);
      setSubmissionResult(res);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر تسليم المحاولة');
    } finally {
      setSubmitting(false);
    }
  }, [session, submitting, submissionResult]);

  useEffect(() => {
    if (!session || submissionResult) {
      return;
    }
    const expiresAtMs = new Date(session.attempt.expiresAt).getTime();
    const serverOffsetMs = new Date(session.serverNow).getTime() - Date.now();

    const interval = window.setInterval(() => {
      const estimatedServerNow = Date.now() + serverOffsetMs;
      const left = Math.max(0, Math.floor((expiresAtMs - estimatedServerNow) / 1000));
      setRemainingSeconds(left);

      if (left === 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void handleSubmitAttempt();
      }
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [session, submissionResult, handleSubmitAttempt]);

  async function handleSelectChoice(questionId: number, choiceId: number) {
    if (!session || submissionResult || submitting) {
      return;
    }

    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: choiceId,
    }));

    try {
      setSaveStatus('saving');
      setSaveError(null);
      await attemptsApi.saveAnswer(session.attempt.id, { questionId, choiceId });
      setSaveStatus('saved');
    } catch (err) {
      setSaveStatus('error');
      setSaveError(
        err instanceof Error
          ? err.message
          : 'تعذر حفظ الإجابة على الخادم — تحقق من اتصالك بالشبكة وأعد المحاولة',
      );
    }
  }

  const currentQuestion = useMemo(() => {
    if (!session || session.questions.length === 0) {
      return null;
    }
    return session.questions[currentIndex] ?? session.questions[0];
  }, [session, currentIndex]);

  const isLowTime = remainingSeconds > 0 && remainingSeconds <= 120;
  const answeredCount = Object.keys(selectedAnswers).length;

  return (
    <div className="app-shell" dir="rtl">
      <AppHeader />

      <main className="page-container" style={{ maxWidth: '960px', margin: '0 auto', padding: '1.5rem' }}>
        {loading ? (
          <section className="card">
            <p className="muted">جاري تحضير جلسة الاختبار والأسئلة...</p>
          </section>
        ) : submissionResult ? (
          <section className="card" style={{ textAlign: 'center', padding: '2rem' }}>
            <h1 style={{ marginBottom: '0.75rem', color: '#166534' }}>
              {submissionResult.status === 'EXPIRED'
                ? 'انتهى وقت الاختبار وتم تسليم محاولتك تلقائيًا'
                : 'تم تسليم محاولتك بنجاح ✓'}
            </h1>
            <p className="muted" style={{ marginBottom: '1.25rem' }}>
              تم إغلاق المحاولة وتصحيح إجاباتك الموضوعية تلقائيًا على الخادم.
            </p>

            {submissionResult.isResultPublished &&
            submissionResult.score !== null &&
            submissionResult.maxScore !== null ? (
              <div
                className="card"
                style={{
                  maxWidth: '340px',
                  margin: '0 auto 1.5rem',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #86efac',
                }}
              >
                <span className="muted">درجتك النهائية</span>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: '#15803d', marginTop: '0.25rem' }}>
                  {submissionResult.score} / {submissionResult.maxScore}
                </div>
              </div>
            ) : (
              <div className="card" style={{ maxWidth: '460px', margin: '0 auto 1.5rem' }}>
                <p>
                  النتيجة غير منشورة حاليًا وفق إعدادات الاختبار. ستتمكن من مشاهدتها فور اعتمادها من قبل أستاذ المقرر.
                </p>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => navigate(`/attempts/${submissionResult.attemptId}/result`)}
              >
                صفحة النتيجة التفصيلية
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => navigate('/exams/join')}
              >
                العودة إلى الاختبارات
              </button>
            </div>
          </section>
        ) : errorMessage ? (
          <section className="card">
            <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              {errorMessage}
            </div>
            <button type="button" className="btn-secondary" onClick={() => navigate('/exams/join')}>
              العودة إلى قائمة الاختبارات
            </button>
          </section>
        ) : session && currentQuestion ? (
          <>
            <section
              className="card"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem',
                marginBottom: '1.25rem',
                borderRight: isLowTime ? '4px solid #dc2626' : '4px solid var(--primary, #2563eb)',
              }}
            >
              <div>
                <span className="role-badge">{session.courseTitle}</span>
                <h1 style={{ margin: '0.35rem 0 0' }}>{session.examTitle}</h1>
                <p className="muted" style={{ fontSize: '0.9rem', marginTop: '0.25rem' }}>
                  تمت الإجابة على {answeredCount} من {session.questions.length} سؤال
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div
                  aria-live="polite"
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    backgroundColor:
                      saveStatus === 'error'
                        ? '#fee2e2'
                        : saveStatus === 'saved'
                          ? '#dcfce7'
                          : '#f1f5f9',
                    color:
                      saveStatus === 'error'
                        ? '#b91c1c'
                        : saveStatus === 'saved'
                          ? '#166534'
                          : '#334155',
                  }}
                >
                  {saveStatus === 'saving' && 'جاري حفظ الإجابة...'}
                  {saveStatus === 'saved' && 'تم حفظ الإجابة على الخادم ✓'}
                  {saveStatus === 'error' && 'فشل حفظ الإجابة!'}
                  {saveStatus === 'idle' && 'الحفظ التلقائي مفعّل'}
                </div>

                <div
                  style={{
                    padding: '0.65rem 1.1rem',
                    borderRadius: '10px',
                    backgroundColor: isLowTime ? '#fee2e2' : '#eff6ff',
                    color: isLowTime ? '#b91c1c' : '#1d4ed8',
                    fontWeight: 700,
                    fontSize: '1.15rem',
                  }}
                  aria-live="polite"
                >
                  الوقت المتبقي: {formatSeconds(remainingSeconds)}
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ backgroundColor: '#15803d' }}
                  disabled={submitting}
                  onClick={() => setConfirmOpen(true)}
                >
                  {submitting ? 'جاري التسليم...' : 'تسليم الاختبار'}
                </button>
              </div>
            </section>

            {confirmOpen && (
              <section
                className="card"
                style={{
                  marginBottom: '1.25rem',
                  border: '2px solid #15803d',
                  backgroundColor: '#f0fdf4',
                }}
              >
                <h3 style={{ marginBottom: '0.5rem' }}>تأكيد تسليم الاختبار نهائيًا</h3>
                <p style={{ marginBottom: '1rem' }}>
                  لقد أجبت على <strong>{answeredCount}</strong> من أصل{' '}
                  <strong>{session.questions.length}</strong> سؤال. بعد التسليم لن تتمكن من تعديل إجاباتك.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ backgroundColor: '#15803d' }}
                    disabled={submitting}
                    onClick={() => void handleSubmitAttempt()}
                  >
                    نعم، تسليم المحاولة الآن
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={submitting}
                    onClick={() => setConfirmOpen(false)}
                  >
                    مراجعة الأسئلة
                  </button>
                </div>
              </section>
            )}

            {saveError && (
              <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
                {saveError}
              </div>
            )}

            <section className="card" style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                {session.questions.map((q, idx) => {
                  const isAnswered = selectedAnswers[q.questionId] !== undefined;
                  const isCurrent = idx === currentIndex;
                  return (
                    <button
                      key={q.questionId}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      style={{
                        minWidth: '38px',
                        height: '38px',
                        borderRadius: '8px',
                        border: isCurrent ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        backgroundColor: isCurrent
                          ? '#2563eb'
                          : isAnswered
                            ? '#dcfce7'
                            : '#ffffff',
                        color: isCurrent ? '#ffffff' : isAnswered ? '#166534' : '#0f172a',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.75rem',
                }}
              >
                <strong>
                  السؤال {currentIndex + 1} من {session.questions.length}
                </strong>
                <span className="role-badge">{currentQuestion.points} درجة</span>
              </div>

              <p style={{ fontSize: '1.1rem', lineHeight: 1.7, marginBottom: '1.25rem' }}>
                {currentQuestion.text}
              </p>

              <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '1.5rem' }}>
                {currentQuestion.choices.map((choice) => {
                  const checked = selectedAnswers[currentQuestion.questionId] === choice.id;
                  return (
                    <label
                      key={choice.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.85rem 1rem',
                        borderRadius: '10px',
                        border: checked ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        backgroundColor: checked ? '#eff6ff' : '#ffffff',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion.questionId}`}
                        checked={checked}
                        disabled={remainingSeconds === 0}
                        onChange={() => void handleSelectChoice(currentQuestion.questionId, choice.id)}
                      />
                      <span>{choice.text}</span>
                    </label>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                >
                  السؤال السابق
                </button>

                <button
                  type="button"
                  className="btn-primary"
                  disabled={currentIndex >= session.questions.length - 1}
                  onClick={() =>
                    setCurrentIndex((prev) => Math.min(session.questions.length - 1, prev + 1))
                  }
                >
                  السؤال التالي
                </button>
              </div>
            </section>
          </>
        ) : (
          <section className="card">
            <p className="muted">لا توجد أسئلة مضافة لهذا الاختبار حتى الآن.</p>
            <button type="button" className="btn-secondary" onClick={() => navigate('/exams/join')}>
              العودة
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
