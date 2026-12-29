import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/auth-layout';
import { useAuth } from '../hooks/use-auth';
import { evaluatePassword, formatAuthError } from '../utils/auth-error-messages';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'INSTRUCTOR'>('INSTRUCTOR');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const checks = useMemo(() => evaluatePassword(password), [password]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setError('يجب أن يتكون الاسم الكامل من حرفين على الأقل.');
      return;
    }

    if (!checks.minLength || !checks.hasLetter || !checks.hasNumber || !checks.noSpaces) {
      setError('يجب أن تتكون كلمة المرور من 8 أحرف على الأقل وتحتوي على حرف ورقم بدون مسافات.');
      return;
    }

    if (password !== confirmPassword) {
      setError('كلمة المرور وتأكيدها غير متطابقتين.');
      return;
    }

    setIsSubmitting(true);

    try {
      await register({
        fullName: trimmedName,
        email: email.trim(),
        password,
        role,
      });
      navigate(role === 'INSTRUCTOR' ? '/workspace' : '/dashboard', { replace: true });
    } catch (err) {
      setError(formatAuthError(err, 'تعذر إنشاء الحساب. يرجى المحاولة مرة أخرى.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="إنشاء حساب جديد"
      subtitle="اختر نوع حسابك وأكمل البيانات لبدء استخدام منصة Academia Quiz."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <fieldset className="role-picker" aria-label="نوع الحساب">
          <legend className="field-label">نوع الحساب</legend>
          <div className="role-picker-grid">
            <button
              type="button"
              className={`role-option ${role === 'INSTRUCTOR' ? 'selected' : ''}`}
              onClick={() => setRole('INSTRUCTOR')}
              aria-pressed={role === 'INSTRUCTOR'}
            >
              <strong>أستاذ</strong>
              <span>إدارة المقررات والطلاب</span>
            </button>
            <button
              type="button"
              className={`role-option ${role === 'STUDENT' ? 'selected' : ''}`}
              onClick={() => setRole('STUDENT')}
              aria-pressed={role === 'STUDENT'}
            >
              <strong>طالب</strong>
              <span>الوصول للمقررات والاختبارات</span>
            </button>
          </div>
        </fieldset>

        <label className="field">
          <span>الاسم الكامل</span>
          <input
            type="text"
            autoComplete="name"
            placeholder="د. ندى المشرقي"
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

        <div className="form-two-col">
          <label className="field">
            <span>كلمة المرور</span>
            <div className="input-with-action">
              <input
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete="new-password"
                placeholder="8 أحرف فأكثر"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                maxLength={128}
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

          <label className="field">
            <span>تأكيد كلمة المرور</span>
            <input
              type={showPassword ? 'text' : 'password'}
              dir="ltr"
              autoComplete="new-password"
              placeholder="أعد الإدخال"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              minLength={8}
              maxLength={128}
              required
            />
          </label>
        </div>

        {password.length > 0 && (
          <div className="password-meter-box">
            <div className="password-meter-head">
              <span>قوة كلمة المرور</span>
              <strong className={`strength-text strength-${checks.level}`}>{checks.label}</strong>
            </div>
            <div className="password-meter-track">
              <div
                className={`password-meter-fill strength-bg-${checks.level}`}
                style={{ width: `${Math.min(100, checks.score * 20)}%` }}
              />
            </div>
            <ul className="password-checks">
              <li className={checks.minLength ? 'ok' : ''}>8 أحرف على الأقل</li>
              <li className={checks.hasLetter ? 'ok' : ''}>حرف إنجليزي واحد على الأقل</li>
              <li className={checks.hasNumber ? 'ok' : ''}>رقم واحد على الأقل</li>
              <li className={checks.noSpaces ? 'ok' : ''}>بدون مسافات</li>
            </ul>
          </div>
        )}

        <button className="btn-primary btn-lg btn-block" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'جارٍ إنشاء الحساب...' : 'إنشاء الحساب'}
        </button>
      </form>

      <p className="auth-footer">
        لديك حساب بالفعل؟ <Link to="/login">تسجيل الدخول</Link>
      </p>
    </AuthLayout>
  );
}
