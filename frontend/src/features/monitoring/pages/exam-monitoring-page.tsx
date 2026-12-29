import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { apiRequest } from '../../../services/api/api-client';

interface MonitoredAttemptRow {
  attemptId: number;
  studentId: number;
  studentName: string;
  studentEmail: string;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED';
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  answeredCount: number;
  totalQuestions: number;
  score: number | null;
  maxScore: number | null;
}

interface ExamMonitoringSummary {
  examId: number;
  examTitle: string;
  status: string;
  durationMinutes: number;
  totalQuestions: number;
  counts: {
    total: number;
    inProgress: number;
    submitted: number;
    expired: number;
  };
  attempts: MonitoredAttemptRow[];
}

export function ExamMonitoringPage() {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<ExamMonitoringSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notificationBanner, setNotificationBanner] = useState<string | null>(null);

  const fetchMonitoring = useCallback(
    async (silent = false) => {
      const id = Number(examId);
      if (!Number.isInteger(id) || id <= 0) {
        setErrorMessage('معرف الاختبار غير صالح');
        setLoading(false);
        return;
      }

      try {
        if (!silent) {
          setLoading(true);
        }
        const data = await apiRequest<ExamMonitoringSummary>(`/monitoring/exams/${id}`, {
          method: 'GET',
        });
        setSummary((prev) => {
          if (
            prev &&
            data.counts.submitted + data.counts.expired >
              prev.counts.submitted + prev.counts.expired
          ) {
            setNotificationBanner('تنبيه مباشر: قام أحد الطلاب بتسليم محاولته للتو.');
          }
          return data;
        });
        setErrorMessage(null);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'تعذر تحميل بيانات مراقبة الاختبار');
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [examId],
  );

  useEffect(() => {
    void fetchMonitoring(false);
    const interval = window.setInterval(() => {
      void fetchMonitoring(true);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [fetchMonitoring]);

  return (
    <div className="app-shell" dir="rtl">
      <AppHeader />

      <main className="page-container" style={{ maxWidth: '1040px', margin: '0 auto', padding: '1.5rem' }}>
        {loading ? (
          <section className="card">
            <p className="muted">جاري تحميل بيانات المراقبة الحية...</p>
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
        ) : summary ? (
          <>
            {notificationBanner && (
              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  backgroundColor: '#eff6ff',
                  border: '1px solid #93c5fd',
                  color: '#1e40af',
                  marginBottom: '1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>{notificationBanner}</span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setNotificationBanner(null)}
                >
                  إغلاق
                </button>
              </div>
            )}

            <section className="card" style={{ marginBottom: '1.5rem' }}>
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
                  <span className="role-badge">مراقبة الاختبار الحية</span>
                  <h1 style={{ margin: '0.4rem 0 0' }}>{summary.examTitle}</h1>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void fetchMonitoring(false)}
                  >
                    تحديث الآن
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => navigate(`/exams/${summary.examId}/results`)}
                  >
                    عرض ونشر النتائج
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '0.75rem',
                }}
              >
                <div className="card">
                  <span className="muted">إجمالي المحاولات</span>
                  <strong style={{ fontSize: '1.5rem' }}>{summary.counts.total}</strong>
                </div>
                <div className="card" style={{ backgroundColor: '#eff6ff' }}>
                  <span className="muted">قيد التنفيذ حاليًا</span>
                  <strong style={{ fontSize: '1.5rem', color: '#1d4ed8' }}>
                    {summary.counts.inProgress}
                  </strong>
                </div>
                <div className="card" style={{ backgroundColor: '#f0fdf4' }}>
                  <span className="muted">تم التسليم</span>
                  <strong style={{ fontSize: '1.5rem', color: '#15803d' }}>
                    {summary.counts.submitted}
                  </strong>
                </div>
                <div className="card" style={{ backgroundColor: '#fef2f2' }}>
                  <span className="muted">منتهية الوقت</span>
                  <strong style={{ fontSize: '1.5rem', color: '#b91c1c' }}>
                    {summary.counts.expired}
                  </strong>
                </div>
              </div>
            </section>

            <section className="card">
              <h2 style={{ marginBottom: '1rem' }}>حالة الطلاب في الاختبار</h2>

              {summary.attempts.length === 0 ? (
                <p className="muted">لم يبدأ أي طالب محاولة في هذا الاختبار بعد.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                        <th style={{ padding: '0.75rem' }}>الطالب</th>
                        <th style={{ padding: '0.75rem' }}>الحالة</th>
                        <th style={{ padding: '0.75rem' }}>التقدم</th>
                        <th style={{ padding: '0.75rem' }}>الدرجة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.attempts.map((att) => (
                        <tr key={att.attemptId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '0.75rem' }}>
                            <strong>{att.studentName}</strong>
                            <div className="muted" style={{ fontSize: '0.85rem' }}>
                              {att.studentEmail}
                            </div>
                          </td>
                          <td style={{ padding: '0.75rem' }}>
                            <span className="role-badge">
                              {att.status === 'IN_PROGRESS'
                                ? 'يؤدي الاختبار'
                                : att.status === 'SUBMITTED'
                                  ? 'تم التسليم ✓'
                                  : 'انتهى الوقت'}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem' }}>
                            {att.answeredCount} / {att.totalQuestions} سؤال
                          </td>
                          <td style={{ padding: '0.75rem' }}>
                            {att.score !== null && att.maxScore !== null
                              ? `${att.score} / ${att.maxScore}`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
