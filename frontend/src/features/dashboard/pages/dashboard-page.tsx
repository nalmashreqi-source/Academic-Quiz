import { Link } from 'react-router-dom';
import { AppHeader } from '../../../app/layouts/app-header';
import { useAuth } from '../../auth/hooks/use-auth';

export function DashboardPage() {
  const { user } = useAuth();
  if (!user) {
    return null;
  }

  const isInstructor = user.role === 'INSTRUCTOR' || user.role === 'ADMIN';

  return (
    <div className="dashboard-shell">
      <AppHeader />

      <main className="dashboard-main">
        <section className="welcome-card">
          <h1>مرحبًا، {user.fullName}</h1>
          <p>
            تم تسجيل دخولك بنجاح ({user.email}). يمكنك الآن إدارة المقررات والطلاب من خلال الوحدات المفعّلة أدناه.
          </p>
        </section>

        <section className="modules-grid" aria-label="وحدات النظام">
          {isInstructor ? (
            <>
              <article className="module-card">
                <h2>المقررات والطلاب (Courses & Students)</h2>
                <p>إنشاء المقررات وتعديلها وإدارة الطلاب المسجلين في كل مقرر.</p>
                <Link className="btn-link-primary" to="/courses">
                  فتح المقررات ←
                </Link>
              </article>
              <article className="module-card">
                <h2>بنك الأسئلة (Question Bank)</h2>
                <p>إنشاء وإدارة أسئلة الاختيار من متعدد.</p>
                <span className="status-chip">المرحلة 3</span>
              </article>
              <article className="module-card">
                <h2>الاختبارات والنتائج (Exams)</h2>
                <p>إعداد الاختبار، نشره، إنشاء رمز الدخول، ومتابعة الدرجات.</p>
                <span className="status-chip">المرحلة 4–6</span>
              </article>
            </>
          ) : (
            <>
              <article className="module-card">
                <h2>مقرراتي الدراسية</h2>
                <p>استعراض المقررات المسجل بها حاليًا.</p>
                <Link className="btn-link-primary" to="/courses">
                  عرض مقرراتي ←
                </Link>
              </article>
              <article className="module-card">
                <h2>الانضمام برمز الاختبار</h2>
                <p>إدخال رمز الاختبار وقراءة التعليمات قبل بدء المحاولة.</p>
                <span className="status-chip">المرحلة 5</span>
              </article>
              <article className="module-card">
                <h2>نتائجي</h2>
                <p>مراجعة الدرجات بعد اعتمادها أو نشرها من الأستاذ.</p>
                <span className="status-chip">المرحلة 6</span>
              </article>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
