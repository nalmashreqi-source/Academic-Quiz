import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/auth-layout';
import { useAuth } from '../hooks/use-auth';
import { formatAuthError } from '../utils/auth-error-messages';

interface RedirectState {
  from?: { pathname?: string };
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const state = location.state as RedirectState | null;
  const redirectTo = state?.from?.pathname && state.from.pathname !== '/login'
    ? state.from.pathname
    : '/dashboard';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(formatAuthError(err, 'تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="تسجيل الدخول"
      subtitle="أدخل بريدك الجامعي وكلمة المرور للوصول إلى مساحة العمل الخاصة بك."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate={false}>
        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <label className="field">
          <span>البريد الإلكتروني</span>
          <input
            type="email"
            dir="ltr"
            autoComplete="email"
            placeholder="name@university.edu"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>كلمة المرور</span>
          <div className="input-with-action">
            <input
              type={showPassword ? 'text' : 'password'}
              dir="ltr"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="input-action-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            >
              {showPassword ? 'إخفاء' : 'إظهار'}
            </button>
          </div>
        </label>

        <button className="btn-primary btn-lg btn-block" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'جارٍ تسجيل الدخول...' : 'دخول إلى المنصة'}
        </button>
      </form>

      <div className="auth-divider">
        <span>مستخدم جديد؟</span>
      </div>

      <p className="auth-footer">
        ليس لديك حساب بعد؟ <Link to="/register">إنشاء حساب جديد</Link>
      </p>
    </AuthLayout>
  );
}
