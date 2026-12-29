import type { ReactNode } from 'react';
import { AppHeader } from '../../../app/layouts/app-header';
import { ApiError } from '../../../services/api/api-client';
import type { ExamDisplayStatus } from '../types/exam.types';
import '../exams.css';

export const STATUS_LABELS: Record<ExamDisplayStatus, string> = {
  DRAFT: 'مسودة', SCHEDULED: 'مجدول', AVAILABLE: 'متاح', ENDED: 'منتهٍ',
};
export function ExamStatusBadge({ status }: { status: ExamDisplayStatus }) {
  return <span className={`ex-status ex-status-${status.toLowerCase()}`}>{STATUS_LABELS[status]}</span>;
}
export function ExamShell({ children }: { children: ReactNode }) {
  return <div className="dashboard-shell"><AppHeader /><main className="dashboard-main"><section className="ex-module" dir="rtl">{children}</section></main></div>;
}
export function ExamError({ message }: { message: string }) {
  return <div className="ex-alert ex-error" role="alert">{message}</div>;
}
export function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.statusCode === 0) return 'تعذر الاتصال بالخادم. تأكدي من تشغيل Backend.';
    if (error.statusCode === 403) return 'لا تملك صلاحية إدارة هذا الاختبار.';
    return error.message;
  }
  return 'حدث خطأ. أعد المحاولة.';
}
export function formatExamDate(value: string | null) {
  if (!value) return 'غير محدد';
  return new Intl.DateTimeFormat('ar-YE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
