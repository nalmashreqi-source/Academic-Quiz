import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../../services/api/api-client';
import { AuthLayout } from '../components/auth-layout';
import { useAuth } from '../hooks/use-auth';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'INSTRUCTOR'>('STUDENT');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر إنشاء الحساب. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="إنشاء حساب جديد"
      subtitle="سجّل كطالب للانضمام للاختبارات أو كأستاذ لإدارة المقررات وبنك الأسئلة."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <label className="field">
          <span>الاسم الكامل</span>
          <input
            type="text"
            autoComplete="name"
            placeholder="أحمد علي"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            minLength={2}
            maxLength={120}
            required
          />
        </label>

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
            autoComplete="new-password"
            placeholder="8 أحرف على الأقل"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            maxLength={128}
            required
          />
        </label>

        <label className="field">
          <span>نوع الحساب</span>
          <select
            value={role}
            onChange={(event) => setRole(event.target.value as 'STUDENT' | 'INSTRUCTOR')}
          >
            <option value="STUDENT">طالب (Student)</option>
            <option value="INSTRUCTOR">أستاذ (Instructor)</option>
          </select>
        </label>

        <button className="btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'جارٍ إنشاء الحساب...' : 'إنشاء حساب'}
        </button>
      </form>

      <p className="auth-footer">
        لديك حساب بالفعل؟ <Link to="/login">تسجيل الدخول</Link>
      </p>
    </AuthLayout>
  );
}
