import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand">
          <span className="brand-badge">AQ</span>
          <div>
            <strong>Academia Quiz</strong>
            <span className="brand-sub">منصة فاهم للاختبارات الجامعية</span>
          </div>
        </div>
        <h1 id="auth-title" className="auth-title">
          {title}
        </h1>
        <p className="auth-subtitle">{subtitle}</p>
        {children}
      </section>
    </main>
  );
}
