import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const HIGHLIGHTS = [
  {
    title: 'إدارة أكاديمية متكاملة',
    description: 'مساحة موحّدة لتنظيم المقررات، المجموعات الدراسية، وبيانات الطلاب بسهولة.',
  },
  {
    title: 'صلاحيات وأمان على مستوى الخادم',
    description: 'حماية الحسابات وتشفير كلمات المرور والتحقق الحي من الدور وحالة الحساب.',
  },
  {
    title: 'تكامل مباشر مع تطبيق فاهم',
    description: 'بيانات مركزية واحدة تربط منصة الأستاذ بتطبيق الطلاب للاختبارات والنتائج.',
  },
];

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="auth-shell">
      <div className="auth-split">
        <aside className="auth-hero" aria-label="تعريف بالمنصة">
          <div className="auth-hero-brand">
            <span className="brand-badge brand-badge-lg">AQ</span>
            <div>
              <strong>Academia Quiz</strong>
              <span>منصة فاهم للاختبارات الجامعية</span>
            </div>
          </div>

          <div className="auth-hero-copy">
            <span className="hero-eyebrow">المنصة الجامعية الموحّدة</span>
            <h2>أدِر مقرراتك واختباراتك من مساحة عمل احترافية واحدة</h2>
            <p>
              بيئة ويب مصممة للأساتذة ومسؤولي النظام والطلاب لتقديم تجربة أكاديمية واضحة، آمنة،
              ومتوافقة مع اللغة العربية واتجاه RTL.
            </p>
          </div>

          <ul className="auth-highlights">
            {HIGHLIGHTS.map((item) => (
              <li key={item.title} className="auth-highlight-item">
                <span className="highlight-dot" aria-hidden="true" />
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.description}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="auth-hero-footer">
            <span>Academia Quiz — Fahm</span>
            <span>نظام إدارة الاختبارات الإلكترونية</span>
          </div>
        </aside>

        <section className="auth-panel" aria-labelledby="auth-title">
          <div className="auth-card">
            <div className="auth-brand auth-mobile-brand">
              <span className="brand-badge">AQ</span>
              <div>
                <strong>Academia Quiz</strong>
                <span className="brand-sub">منصة فاهم للاختبارات الجامعية</span>
              </div>
            </div>

            <div className="auth-card-head">
              <h1 id="auth-title" className="auth-title">
                {title}
              </h1>
              <p className="auth-subtitle">{subtitle}</p>
            </div>

            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
