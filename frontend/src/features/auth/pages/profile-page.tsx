import { useState, type FormEvent } from 'react';
import { AppHeader } from '../../../app/layouts/app-header';
import { ApiError } from '../../../services/api/api-client';
import { useAuth } from '../hooks/use-auth';
import { authApi } from '../services/auth-api';

export function ProfilePage() {
  const { user, setUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  if (!user) {
    return null;
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);
    setIsSavingProfile(true);

    try {
      const updated = await authApi.updateProfile({
        fullName: fullName.trim(),
        email: email.trim(),
      });
      setUser(updated);
      setProfileSuccess('تم تحديث بيانات حسابك بنجاح.');
    } catch (err) {
      setProfileError(err instanceof ApiError ? err.message : 'تعذر تحديث بيانات الحساب.');
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('كلمة المرور الجديدة وتأكيدها غير متطابقتين.');
      return;
    }

    setIsChangingPassword(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('تم تغيير كلمة المرور بنجاح.');
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.message : 'تعذر تغيير كلمة المرور.');
    } finally {
      setIsChangingPassword(false);
    }
  }

  return (
    <div className="dashboard-shell">
      <AppHeader />

      <main className="dashboard-main">
        <section className="page-header-row">
          <div>
            <h1>إعدادات الحساب</h1>
            <p className="muted-text">حدّث بياناتك الشخصية أو غيّر كلمة المرور الخاصة بك.</p>
          </div>
        </section>

        <div className="two-col-grid">
          <section className="panel-card" aria-labelledby="profile-info-title">
            <div className="panel-header">
              <h2 id="profile-info-title">البيانات الشخصية</h2>
              <p className="muted-text">الاسم الكامل والبريد الإلكتروني المستخدم لتسجيل الدخول.</p>
            </div>

            <form className="auth-form" onSubmit={handleProfileSubmit}>
              {profileError && (
                <div className="alert-error" role="alert">
                  {profileError}
                </div>
              )}
              {profileSuccess && (
                <div className="alert-success" role="status">
                  {profileSuccess}
                </div>
              )}

              <label className="field">
                <span>الاسم الكامل</span>
                <input
                  type="text"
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
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>

              <button className="btn-primary" type="submit" disabled={isSavingProfile}>
                {isSavingProfile ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
              </button>
            </form>
          </section>

          <section className="panel-card" aria-labelledby="change-password-title">
            <div className="panel-header">
              <h2 id="change-password-title">تغيير كلمة المرور</h2>
              <p className="muted-text">استخدم كلمة مرور قوية لا تقل عن 8 أحرف.</p>
            </div>

            <form className="auth-form" onSubmit={handlePasswordSubmit}>
              {passwordError && (
                <div className="alert-error" role="alert">
                  {passwordError}
                </div>
              )}
              {passwordSuccess && (
                <div className="alert-success" role="status">
                  {passwordSuccess}
                </div>
              )}

              <label className="field">
                <span>كلمة المرور الحالية</span>
                <input
                  type="password"
                  dir="ltr"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </label>

              <label className="field">
                <span>كلمة المرور الجديدة</span>
                <input
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  minLength={8}
                  maxLength={128}
                  required
                />
              </label>

              <label className="field">
                <span>تأكيد كلمة المرور الجديدة</span>
                <input
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  minLength={8}
                  maxLength={128}
                  required
                />
              </label>

              <button className="btn-primary" type="submit" disabled={isChangingPassword}>
                {isChangingPassword ? 'جارٍ التحديث...' : 'تغيير كلمة المرور'}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
