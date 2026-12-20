import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../../services/api/api-client';
import { AuthLayout } from '../components/auth-layout';
import { useAuth } from '../hooks/use-auth';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="تسجيل الدخول"
      subtitle="أدخل بريدك الإلكتروني وكلمة المرور للوصول إلى منصة الاختبارات."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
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
          <input
            type="password"
            dir="ltr"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>

        <button className="btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'جارٍ تسجيل الدخول...' : 'دخول'}
        </button>
      </form>

      <p className="auth-footer">
        ليس لديك حساب؟ <Link to="/register">إنشاء حساب جديد</Link>
      </p>
    </AuthLayout>
  );
}
