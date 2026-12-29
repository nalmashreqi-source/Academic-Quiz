import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { resultsApi, type ExamResultsOverview } from '../services/results-api';

export function ExamResultsPage() {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<ExamResultsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    const id = Number(examId);
    if (!Number.isInteger(id) || id <= 0) {
      setErrorMessage('معرف الاختبار غير صالح');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setErrorMessage(null);
      const data = await resultsApi.getExamResults(id);
      setOverview(data);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر تحميل نتائج الاختبار');
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handlePublishAll() {
    if (!overview) {
      return;
    }
    try {
      setPublishing(true);
      setStatusMessage(null);
      setErrorMessage(null);
      const res = await resultsApi.publishExamResults(overview.examId);
      setStatusMessage(`تم نشر ${res.publishedCount} نتيجة بنجاح وإتاحتها للطلاب.`);
      await loadOverview();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر نشر النتائج');
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="app-shell" dir="rtl">
      <AppHeader />

      <main className="page-container" style={{ maxWidth: '1040px', margin: '0 auto', padding: '1.5rem' }}>
        {loading ? (
          <section className="card">
            <p className="muted">جاري تحميل نتائج الطلاب...</p>
          </section>
        ) : errorMessage ? (
          <section className="card">
            <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              {errorMessage}
            </div>
            <button type="button" className="btn-secondary" onClick={() => navigate('/workspace')}>
              العودة إلى مساحة العمل
            </button>
          </section>
        ) : overview ? (
          <section className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem',
                marginBottom: '1.25rem',
              }}
            >
              <div>
                <span className="role-badge">{overview.courseCode} - {overview.courseTitle}</span>
                <h1 style={{ margin: '0.4rem 0 0' }}>نتائج الاختبار: {overview.examTitle}</h1>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => navigate(`/exams/${overview.examId}/monitoring`)}
                >
                  لوحة المراقبة الحية
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={publishing || overview.results.every((r) => r.isPublished)}
                  onClick={() => void handlePublishAll()}
                >
                  {publishing ? 'جاري النشر...' : 'نشر جميع النتائج للطلاب'}
                </button>
              </div>
            </div>

            {statusMessage && (
              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: '#dcfce7',
                  color: '#166534',
                  marginBottom: '1rem',
                  fontWeight: 600,
                }}
              >
                {statusMessage}
              </div>
            )}

            {overview.results.length === 0 ? (
              <p className="muted">لا توجد محاولات مسلّمة لهذا الاختبار حتى الآن.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                      <th style={{ padding: '0.75rem' }}>اسم الطالب</th>
                      <th style={{ padding: '0.75rem' }}>البريد الإلكتروني</th>
                      <th style={{ padding: '0.75rem' }}>الدرجة</th>
                      <th style={{ padding: '0.75rem' }}>النسبة</th>
                      <th style={{ padding: '0.75rem' }}>حالة النشر</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.results.map((row) => (
                      <tr key={row.attemptId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '0.75rem', fontWeight: 600 }}>{row.studentName}</td>
                        <td style={{ padding: '0.75rem' }}>{row.studentEmail}</td>
                        <td style={{ padding: '0.75rem' }}>
                          {row.score} / {row.maxScore}
                        </td>
                        <td style={{ padding: '0.75rem' }}>{row.percentage}%</td>
                        <td style={{ padding: '0.75rem' }}>
                          <span className="role-badge">
                            {row.isPublished ? 'منشورة ✓' : 'بانتظار النشر'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : null}
      </main>
    </div>
  );
}
