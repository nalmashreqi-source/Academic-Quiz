import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppHeader } from '../../../app/layouts/app-header';
import { useAuth } from '../hooks/use-auth';
import { usersApi } from '../services/users-api';
import type { PublicUser, UserRole } from '../types/auth.types';
import {
  ROLE_LABELS,
  formatArabicDate,
  formatAuthError,
  getInitials,
} from '../utils/auth-error-messages';

export function UsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<PublicUser[]>([]);
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [selectedUser, setSelectedUser] = useState<PublicUser | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await usersApi.list({
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(statusFilter === 'all' ? {} : { isActive: statusFilter === 'active' }),
      });
      setUsers(data);
    } catch (err) {
      setError(formatAuthError(err, 'تعذر تحميل المستخدمين.'));
    } finally {
      setIsLoading(false);
    }
  }, [roleFilter, statusFilter, search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const stats = useMemo(
    () => ({
      total: users.length,
      active: users.filter((u) => u.isActive).length,
      instructors: users.filter((u) => u.role === 'INSTRUCTOR').length,
      students: users.filter((u) => u.role === 'STUDENT').length,
    }),
    [users],
  );

  async function handleRoleChange(target: PublicUser, nextRole: UserRole) {
    setError(null);
    setFeedback(null);
    setBusyUserId(target.id);
    try {
      const updated = await usersApi.updateRole(target.id, nextRole);
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (selectedUser?.id === updated.id) {
        setSelectedUser(updated);
      }
      setFeedback(`تم تحديث دور ${updated.fullName} إلى «${ROLE_LABELS[updated.role]}».`);
    } catch (err) {
      setError(formatAuthError(err, 'تعذر تغيير دور المستخدم.'));
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleToggleStatus(target: PublicUser) {
    const actionText = target.isActive ? 'تعطيل' : 'تفعيل';
    const confirmed = window.confirm(`هل أنت متأكد من ${actionText} حساب "${target.fullName}"؟`);
    if (!confirmed) {
      return;
    }

    setError(null);
    setFeedback(null);
    setBusyUserId(target.id);
    try {
      const updated = await usersApi.updateStatus(target.id, !target.isActive);
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (selectedUser?.id === updated.id) {
        setSelectedUser(updated);
      }
      setFeedback(
        updated.isActive
          ? `تم تفعيل حساب ${updated.fullName}.`
          : `تم تعطيل حساب ${updated.fullName} وإيقاف وصوله فورًا.`,
      );
    } catch (err) {
      setError(formatAuthError(err, 'تعذر تحديث حالة الحساب.'));
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleOpenDetails(userId: number) {
    setError(null);
    setIsLoadingDetails(true);
    try {
      const freshUser = await usersApi.getById(userId);
      setSelectedUser(freshUser);
    } catch (err) {
      setError(formatAuthError(err, 'تعذر جلب تفاصيل المستخدم.'));
    } finally {
      setIsLoadingDetails(false);
    }
  }

  return (
    <div className="dashboard-shell">
      <AppHeader />

      <main className="dashboard-main">
        <section className="page-header-row">
          <div>
            <h1>إدارة المستخدمين والصلاحيات</h1>
            <p className="muted-text">عرض الحسابات، تعديل الأدوار، وتفعيل أو تعطيل الوصول بشكل فوري.</p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void loadUsers()}
            disabled={isLoading}
          >
            تحديث القائمة
          </button>
        </section>

        <section className="kpi-grid" aria-label="إحصائيات القائمة الحالية">
          <article className="kpi-card">
            <span className="kpi-label">النتائج المعروضة</span>
            <strong className="kpi-value">{isLoading ? '—' : stats.total}</strong>
            <span className="kpi-meta">وفق عوامل التصفية الحالية</span>
          </article>
          <article className="kpi-card">
            <span className="kpi-label">حسابات نشطة</span>
            <strong className="kpi-value">{isLoading ? '—' : stats.active}</strong>
            <span className="kpi-meta">{stats.total - stats.active} معطّل</span>
          </article>
          <article className="kpi-card">
            <span className="kpi-label">الأساتذة</span>
            <strong className="kpi-value">{isLoading ? '—' : stats.instructors}</strong>
            <span className="kpi-meta">صلاحية إدارة المقررات</span>
          </article>
          <article className="kpi-card">
            <span className="kpi-label">الطلاب</span>
            <strong className="kpi-value">{isLoading ? '—' : stats.students}</strong>
            <span className="kpi-meta">صلاحية الانضمام للاختبارات</span>
          </article>
        </section>

        <section className="panel-card">
          <div className="filters-row users-filters">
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
              <option value="ADMIN">مسؤول النظام</option>
              <option value="INSTRUCTOR">أستاذ</option>
              <option value="STUDENT">طالب</option>
            </select>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'all' | 'active' | 'inactive')
              }
              aria-label="تصفية حسب الحالة"
            >
              <option value="all">كل الحالات</option>
              <option value="active">نشط فقط</option>
              <option value="inactive">معطّل فقط</option>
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
            <div className="skeleton-list" aria-busy="true">
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
            </div>
          ) : users.length === 0 ? (
            <div className="empty-state">لا يوجد مستخدمون مطابقون لمعايير البحث والتصفية.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>المستخدم</th>
                    <th>البريد الإلكتروني</th>
                    <th>الدور</th>
                    <th>الحالة</th>
                    <th>تاريخ الإنشاء</th>
                    <th>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => {
                    const isSelf = item.id === currentUser?.id;
                    const isBusy = busyUserId === item.id;
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="table-user-cell">
                            <span className="avatar-circle avatar-sm">{getInitials(item.fullName)}</span>
                            <div>
                              <strong>
                                {item.fullName} {isSelf && <span className="status-chip">أنت</span>}
                              </strong>
                              <span className="muted-cell" dir="ltr">
                                #{item.id}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td dir="ltr">{item.email}</td>
                        <td>
                          <select
                            className="compact-select"
                            value={item.role}
                            disabled={isSelf || isBusy}
                            onChange={(event) =>
                              void handleRoleChange(item, event.target.value as UserRole)
                            }
                            aria-label={`دور ${item.fullName}`}
                          >
                            <option value="STUDENT">طالب</option>
                            <option value="INSTRUCTOR">أستاذ</option>
                            <option value="ADMIN">مسؤول النظام</option>
                          </select>
                        </td>
                        <td>
                          <span className={item.isActive ? 'status-active' : 'status-inactive'}>
                            {item.isActive ? 'نشط' : 'معطّل'}
                          </span>
                        </td>
                        <td className="muted-cell">{formatArabicDate(item.createdAt)}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => void handleOpenDetails(item.id)}
                              disabled={isLoadingDetails}
                            >
                              تفاصيل
                            </button>
                            <button
                              className={item.isActive ? 'btn-danger-outline btn-sm' : 'btn-secondary btn-sm'}
                              type="button"
                              disabled={isSelf || isBusy}
                              onClick={() => void handleToggleStatus(item)}
                            >
                              {item.isActive ? 'تعطيل' : 'تفعيل'}
                            </button>
                          </div>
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

      {selectedUser && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-detail-title"
          onClick={() => setSelectedUser(null)}
        >
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2 id="user-detail-title">تفاصيل الحساب</h2>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setSelectedUser(null)}
                aria-label="إغلاق"
              >
                ×
              </button>
            </div>

            <div className="owner-header">
              <span className="avatar-circle avatar-lg">{getInitials(selectedUser.fullName)}</span>
              <div className="owner-copy">
                <div className="profile-badges-row">
                  <span className="role-badge">{ROLE_LABELS[selectedUser.role]}</span>
                  <span className={selectedUser.isActive ? 'status-active' : 'status-inactive'}>
                    {selectedUser.isActive ? 'نشط' : 'معطّل'}
                  </span>
                </div>
                <h3>{selectedUser.fullName}</h3>
                <p className="muted-text" dir="ltr">
                  {selectedUser.email}
                </p>
              </div>
            </div>

            <dl className="profile-meta-grid modal-meta-grid">
              <div>
                <dt>معرّف المستخدم</dt>
                <dd dir="ltr">#{selectedUser.id}</dd>
              </div>
              <div>
                <dt>الدور</dt>
                <dd>{ROLE_LABELS[selectedUser.role]}</dd>
              </div>
              <div>
                <dt>تاريخ الإنشاء</dt>
                <dd>{formatArabicDate(selectedUser.createdAt)}</dd>
              </div>
              <div>
                <dt>آخر تحديث</dt>
                <dd>{formatArabicDate(selectedUser.updatedAt)}</dd>
              </div>
            </dl>

            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setSelectedUser(null)}>
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
