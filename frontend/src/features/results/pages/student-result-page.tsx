import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { resultsApi, type StudentResultView } from '../services/results-api';

export function StudentResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const [result, setResult] = useState<StudentResultView | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const id = Number(attemptId);
    if (!Number.isInteger(id) || id <= 0) {
      setErrorMessage('معرف المحاولة غير صالح');
      setLoading(false);
      return;
    }

    let active = true;
    async function loadResult() {
      try {
        setLoading(true);
        const data = await resultsApi.getMyAttemptResult(id);
        if (active) {
          setResult(data);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : 'تعذر تحميل النتيجة');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadResult();
    return () => {
      active = false;
    };
  }, [attemptId]);

  return (
    <div className="app-shell" dir="rtl">
      <AppHeader />

      <main className="page-container" style={{ maxWidth: '960px', margin: '0 auto', padding: '1.5rem' }}>
        {loading ? (
          <section className="card">
            <p className="muted">جاري تحميل النتيجة...</p>
          </section>
        ) : errorMessage ? (
          <section className="card">
            <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              {errorMessage}
            </div>
            <button type="button" className="btn-secondary" onClick={() => navigate('/results/history')}>
              العودة إلى سجل المحاولات
            </button>
          </section>
        ) : result ? (
          <>
            <section className="card" style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <span className="role-badge">{result.courseCode} - {result.courseTitle}</span>
                  <h1 style={{ margin: '0.4rem 0' }}>{result.examTitle}</h1>
                </div>
                <button type="button" className="btn-secondary" onClick={() => navigate('/results/history')}>
                  سجل محاولاتي
                </button>
              </div>

              {!result.isPublished ? (
                <div className="card" style={{ marginTop: '1rem', backgroundColor: '#fffbeb', border: '1px solid #fcd34d' }}>
                  <h3>النتيجة غير منشورة بعد</h3>
                  <p className="muted" style={{ marginTop: '0.35rem' }}>
                    تم تسليم محاولتك بنجاح، وستظهر الدرجة وتفاصيل الإجابات فور اعتماد ونشر النتيجة من قبل أستاذ المقرر.
                  </p>
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '1rem',
                    marginTop: '1rem',
                  }}
                >
                  <div className="card" style={{ backgroundColor: '#f0fdf4' }}>
                    <span className="muted">الدرجة المستحقة</span>
                    <strong style={{ fontSize: '1.5rem', color: '#15803d' }}>
                      {result.score} / {result.maxScore}
                    </strong>
                  </div>
                  <div className="card">
                    <span className="muted">النسبة المئوية</span>
                    <strong style={{ fontSize: '1.5rem' }}>{result.percentage ?? 0}%</strong>
                  </div>
                  <div className="card">
                    <span className="muted">حالة التسليم</span>
                    <strong>{result.attemptStatus === 'EXPIRED' ? 'تسليم تلقائي (انتهى الوقت)' : 'مسلّم'}</strong>
                  </div>
                </div>
              )}
            </section>

            {result.isPublished && result.breakdown.length > 0 && (
              <section className="card">
                <h2 style={{ marginBottom: '1rem' }}>مراجعة الأسئلة والإجابات</h2>
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {result.breakdown.map((item) => (
                    <div
                      key={item.questionId}
                      className="card"
                      style={{
                        borderRight: item.isCorrect ? '4px solid #16a34a' : '4px solid #dc2626',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <strong>السؤال {item.position}</strong>
                        <span className="role-badge">
                          {item.earnedPoints} / {item.points} درجة
                        </span>
                      </div>
                      <p style={{ marginBottom: '0.75rem' }}>{item.text}</p>
                      <p style={{ fontSize: '0.95rem', color: item.isCorrect ? '#15803d' : '#b91c1c' }}>
                        إجابتك: <strong>{item.selectedChoiceText ?? 'لم يتم اختيار إجابة'}</strong>
                      </p>
                      {!item.isCorrect && item.correctChoiceText && (
                        <p style={{ fontSize: '0.95rem', color: '#15803d', marginTop: '0.25rem' }}>
                          الإجابة الصحيحة: <strong>{item.correctChoiceText}</strong>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
