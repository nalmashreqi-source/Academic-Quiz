import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AppHeader } from '../../../app/layouts/app-header';
import { useAuth } from '../hooks/use-auth';
import { authApi } from '../services/auth-api';
import {
  ROLE_LABELS,
  evaluatePassword,
  formatArabicDate,
  formatAuthError,
  getInitials,
} from '../utils/auth-error-messages';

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
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setEmail(user.email);
    }
  }, [user]);

  const checks = useMemo(() => evaluatePassword(newPassword), [newPassword]);

  if (!user) {
    return null;
  }

  const isDirty = fullName.trim() !== user.fullName || email.trim().toLowerCase() !== user.email.toLowerCase();

  function handleResetProfile() {
    if (!user) return;
    setFullName(user.fullName);
    setEmail(user.email);
    setProfileError(null);
    setProfileSuccess(null);
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setProfileError('يجب أن يتكون الاسم الكامل من حرفين على الأقل.');
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await authApi.updateProfile({
        fullName: trimmedName,
        email: email.trim(),
      });
      setUser(updated);
      setProfileSuccess('تم تحديث بيانات حسابك وحفظها بنجاح.');
    } catch (err) {
      setProfileError(formatAuthError(err, 'تعذر تحديث بيانات الحساب.'));
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!checks.minLength || !checks.hasLetter || !checks.hasNumber || !checks.noSpaces) {
      setPasswordError('يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل وتحتوي على حرف ورقم بدون مسافات.');
      return;
    }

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
      setPasswordError(formatAuthError(err, 'تعذر تغيير كلمة المرور.'));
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
            <h1>إعدادات الحساب والأمان</h1>
            <p className="muted-text">عرض بيانات حسابك، تعديل المعلومات الشخصية، وإدارة كلمة المرور.</p>
          </div>
        </section>

        <section className="panel-card profile-summary-card" aria-label="ملخص الحساب">
          <div className="profile-summary-main">
            <span className="avatar-circle avatar-xl">{getInitials(user.fullName)}</span>
            <div className="profile-summary-copy">
              <div className="profile-badges-row">
                <span className="role-badge">{ROLE_LABELS[user.role]}</span>
                <span className={user.isActive ? 'status-active' : 'status-inactive'}>
                  {user.isActive ? 'حساب نشط' : 'حساب معطّل'}
                </span>
              </div>
              <h2>{user.fullName}</h2>
              <p className="muted-text" dir="ltr">
                {user.email}
              </p>
            </div>
          </div>

          <dl className="profile-meta-grid">
            <div>
              <dt>رقم المستخدم</dt>
              <dd dir="ltr">#{user.id}</dd>
            </div>
            <div>
              <dt>الدور في النظام</dt>
              <dd>{ROLE_LABELS[user.role]}</dd>
            </div>
            <div>
              <dt>تاريخ الإنشاء</dt>
              <dd>{formatArabicDate(user.createdAt)}</dd>
            </div>
            <div>
              <dt>آخر تحديث</dt>
              <dd>{formatArabicDate(user.updatedAt)}</dd>
            </div>
          </dl>
        </section>

        <div className="two-col-grid">
          <section className="panel-card" aria-labelledby="profile-info-title">
            <div className="panel-header">
              <h2 id="profile-info-title">البيانات الشخصية</h2>
              <p className="muted-text">تظهر هذه المعلومات في مقرراتك وداخل مساحة العمل.</p>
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

              <div className="form-actions-row">
                <button className="btn-primary" type="submit" disabled={isSavingProfile || !isDirty}>
                  {isSavingProfile ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
                </button>
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={handleResetProfile}
                  disabled={!isDirty || isSavingProfile}
                >
                  إلغاء التعديلات
                </button>
              </div>
            </form>
          </section>

          <section className="panel-card" aria-labelledby="change-password-title">
            <div className="panel-header-row">
              <div>
                <h2 id="change-password-title">الأمان وكلمة المرور</h2>
                <p className="muted-text">اختر كلمة مرور قوية مكونة من حروف وأرقام بدون مسافات.</p>
              </div>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => setShowPasswords((prev) => !prev)}
              >
                {showPasswords ? 'إخفاء' : 'إظهار'}
              </button>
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
                  type={showPasswords ? 'text' : 'password'}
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
                  type={showPasswords ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  minLength={8}
                  maxLength={128}
                  required
                />
              </label>

              {newPassword.length > 0 && (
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
                    <li className={checks.hasLetter ? 'ok' : ''}>حرف إنجليزي واحد</li>
                    <li className={checks.hasNumber ? 'ok' : ''}>رقم واحد</li>
                    <li className={checks.noSpaces ? 'ok' : ''}>بدون مسافات</li>
                  </ul>
                </div>
              )}

              <label className="field">
                <span>تأكيد كلمة المرور الجديدة</span>
                <input
                  type={showPasswords ? 'text' : 'password'}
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
