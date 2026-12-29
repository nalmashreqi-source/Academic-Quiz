import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { resultsApi, type StudentAttemptHistoryItem } from '../services/results-api';

export function StudentHistoryPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<StudentAttemptHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      try {
        setLoading(true);
        const data = await resultsApi.listMyHistory();
        if (active) {
          setItems(data);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : 'تعذر تحميل سجل المحاولات');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadHistory();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app-shell" dir="rtl">
      <AppHeader />

      <main className="page-container" style={{ maxWidth: '960px', margin: '0 auto', padding: '1.5rem' }}>
        <section className="card">
          <h1 style={{ marginBottom: '0.5rem' }}>نتائجي وسجل المحاولات</h1>
          <p className="muted" style={{ marginBottom: '1.25rem' }}>
            تابع جميع محاولاتك السابقة والنتائج المعتمدة من أساتذة المقررات.
          </p>

          {errorMessage && (
            <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              {errorMessage}
            </div>
          )}

          {loading ? (
            <p className="muted">جاري تحميل السجل...</p>
          ) : items.length === 0 ? (
            <p className="muted">لم تقم بأي محاولة اختبار حتى الآن.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.9rem' }}>
              {items.map((item) => (
                <div
                  key={item.attemptId}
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
                    <span className="role-badge">{item.courseCode}</span>
                    <h3 style={{ margin: '0.35rem 0' }}>{item.examTitle}</h3>
                    <p className="muted" style={{ fontSize: '0.9rem' }}>
                      الحالة: {item.status === 'IN_PROGRESS' ? 'جارية' : item.status === 'EXPIRED' ? 'منتهية الوقت' : 'مسلّمة'}
                      {' • '}
                      النتيجة:{' '}
                      {item.isPublished && item.score !== null && item.maxScore !== null
                        ? `${item.score} / ${item.maxScore}`
                        : 'غير منشورة بعد'}
                    </p>
                  </div>

                  {item.status === 'IN_PROGRESS' ? (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => navigate(`/exams/${item.examId}/take`)}
                    >
                      متابعة المحاولة
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => navigate(`/attempts/${item.attemptId}/result`)}
                    >
                      عرض التفاصيل
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
