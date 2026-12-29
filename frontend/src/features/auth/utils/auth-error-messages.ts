import { ApiError } from '../../../services/api/api-client';
import type { UserRole } from '../types/auth.types';

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'مسؤول النظام',
  INSTRUCTOR: 'أستاذ',
  STUDENT: 'طالب',
};

const EXACT_MESSAGES: Array<[RegExp, string]> = [
  [/invalid email or password/i, 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'],
  [/account is inactive/i, 'هذا الحساب معطّل حاليًا. تواصل مع مسؤول النظام.'],
  [/an account with this email already exists/i, 'يوجد حساب مسجّل بهذا البريد الإلكتروني بالفعل.'],
  [/this email is already in use/i, 'هذا البريد الإلكتروني مستخدم في حساب آخر.'],
  [/current password is incorrect/i, 'كلمة المرور الحالية غير صحيحة.'],
  [
    /new password must be different/i,
    'يجب أن تكون كلمة المرور الجديدة مختلفة عن كلمة المرور الحالية.',
  ],
  [/self-registration as admin/i, 'لا يمكن إنشاء حساب مسؤول نظام عن طريق التسجيل الذاتي.'],
  [
    /administrators cannot change their own role/i,
    'لا يمكن لمسؤول النظام تغيير دور حسابه الشخصي.',
  ],
  [
    /administrators cannot deactivate their own account/i,
    'لا يمكن لمسؤول النظام تعطيل حسابه الشخصي.',
  ],
  [/user account not found or inactive/i, 'الحساب غير موجود أو تم تعطيله.'],
  [/user not found/i, 'المستخدم غير موجود.'],
  [/password must contain at least one letter, one number, and no spaces/i, 'يجب أن تحتوي كلمة المرور على حرف واحد ورقم واحد على الأقل بدون مسافات.'],
  [/full name must be at least 2 characters/i, 'يجب أن يتكون الاسم الكامل من حرفين على الأقل.'],
  [/must be longer than or equal to 8 characters/i, 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.'],
  [/must be an email/i, 'يرجى إدخال بريد إلكتروني صحيح.'],
  [/you do not have permission/i, 'ليس لديك صلاحية للوصول إلى هذا المورد.'],
  [/only instructors and administrators/i, 'هذه المساحة مخصصة للأساتذة ومسؤولي النظام فقط.'],
  [/network error/i, 'تعذر الاتصال بالخادم. تحقق من اتصالك أو تشغيل الخادم.'],
];

export function formatAuthError(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) {
    return fallback;
  }

  for (const [pattern, arabic] of EXACT_MESSAGES) {
    if (pattern.test(error.message)) {
      return arabic;
    }
  }

  if (error.statusCode === 0) {
    return 'تعذر الاتصال بالخادم. تأكد من تشغيل الخادم ثم أعد المحاولة.';
  }
  if (error.statusCode === 401) {
    return 'انتهت الجلسة أو بيانات الدخول غير صالحة.';
  }
  if (error.statusCode === 403) {
    return 'ليس لديك صلاحية لتنفيذ هذا الإجراء.';
  }

  return error.message || fallback;
}

export interface PasswordChecks {
  minLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  noSpaces: boolean;
  score: number;
  label: string;
  level: 'weak' | 'medium' | 'strong';
}

export function evaluatePassword(password: string): PasswordChecks {
  const minLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const noSpaces = password.length > 0 && !/\s/.test(password);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(password);
  const isLong = password.length >= 12;

  const passedCore = [minLength, hasLetter, hasNumber, noSpaces].filter(Boolean).length;
  let score = passedCore;
  if (minLength && hasLetter && hasNumber && (hasSpecial || isLong)) {
    score = 5;
  }

  if (score <= 2) {
    return { minLength, hasLetter, hasNumber, noSpaces, score, label: 'ضعيفة', level: 'weak' };
  }
  if (score <= 4) {
    return { minLength, hasLetter, hasNumber, noSpaces, score, label: 'جيدة', level: 'medium' };
  }
  return { minLength, hasLetter, hasNumber, noSpaces, score, label: 'قوية جدًا', level: 'strong' };
}

export function getInitials(fullName: string): string {
  const cleaned = fullName.replace(/^(د\.|أ\.|Dr\.|Prof\.)\s*/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AQ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatArabicDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('ar-SA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}
