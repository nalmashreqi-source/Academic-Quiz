import { useCallback, useEffect, useState } from 'react';
import { AppHeader } from '../../../app/layouts/app-header';
import { ApiError } from '../../../services/api/api-client';
import { useAuth } from '../hooks/use-auth';
import { usersApi } from '../services/users-api';
import type { PublicUser, UserRole } from '../types/auth.types';

export function UsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<PublicUser[]>([]);
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await usersApi.list({
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setUsers(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر تحميل المستخدمين.');
    } finally {
      setIsLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function handleRoleChange(target: PublicUser, nextRole: UserRole) {
    setError(null);
    setFeedback(null);
    try {
      const updated = await usersApi.updateRole(target.id, nextRole);
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback(`تم تحديث دور ${updated.fullName} إلى ${updated.role}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر تغيير دور المستخدم.');
    }
  }

  async function handleToggleStatus(target: PublicUser) {
    setError(null);
    setFeedback(null);
    try {
      const updated = await usersApi.updateStatus(target.id, !target.isActive);
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback(
        updated.isActive
          ? `تم تفعيل حساب ${updated.fullName}.`
          : `تم تعطيل حساب ${updated.fullName}.`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر تحديث حالة الحساب.');
    }
  }

  return (
    <div className="dashboard-shell">
      <AppHeader />

      <main className="dashboard-main">
        <section className="page-header-row">
          <div>
            <h1>إدارة المستخدمين</h1>
            <p className="muted-text">عرض الحسابات وتعديل الأدوار وتفعيل أو تعطيل الوصول.</p>
          </div>
        </section>

        <section className="panel-card">
          <div className="filters-row">
            <input
              type="search"
              placeholder="ابحث بالاسم أو البريد الإلكتروني..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as UserRole | '')}
              aria-label="تصفية حسب الدور"
            >
              <option value="">كل الأدوار</option>
              <option value="ADMIN">مسؤول (ADMIN)</option>
              <option value="INSTRUCTOR">أستاذ (INSTRUCTOR)</option>
              <option value="STUDENT">طالب (STUDENT)</option>
            </select>
          </div>

          {error && (
            <div className="alert-error" role="alert">
              {error}
            </div>
          )}
          {feedback && (
            <div className="alert-success" role="status">
              {feedback}
            </div>
          )}

          {isLoading ? (
            <p className="muted-text">جارٍ تحميل المستخدمين...</p>
          ) : users.length === 0 ? (
            <div className="empty-state">لا يوجد مستخدمون مطابقون للبحث.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>الاسم</th>
                    <th>البريد الإلكتروني</th>
                    <th>الدور</th>
                    <th>الحالة</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => {
                    const isSelf = item.id === currentUser?.id;
                    return (
                      <tr key={item.id}>
                        <td>
                          {item.fullName} {isSelf && <span className="status-chip">أنت</span>}
                        </td>
                        <td dir="ltr">{item.email}</td>
                        <td>
                          <select
                            className="compact-select"
                            value={item.role}
                            disabled={isSelf}
                            onChange={(event) =>
                              void handleRoleChange(item, event.target.value as UserRole)
                            }
                            aria-label={`دور ${item.fullName}`}
                          >
                            <option value="STUDENT">STUDENT</option>
                            <option value="INSTRUCTOR">INSTRUCTOR</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>
                        <td>
                          <span className={item.isActive ? 'status-active' : 'status-inactive'}>
                            {item.isActive ? 'نشط' : 'معطّل'}
                          </span>
                        </td>
                        <td>
                          <button
                            className={item.isActive ? 'btn-danger-outline btn-sm' : 'btn-secondary btn-sm'}
                            type="button"
                            disabled={isSelf}
                            onClick={() => void handleToggleStatus(item)}
                          >
                            {item.isActive ? 'تعطيل' : 'تفعيل'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
