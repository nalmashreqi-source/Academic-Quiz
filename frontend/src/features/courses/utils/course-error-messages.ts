import { ApiError } from '../../../services/api/api-client';

const EXACT_OR_PATTERN_MESSAGES: Array<{ test: (msg: string) => boolean; ar: string }> = [
  {
    test: (msg) => /course code .* already in use/i.test(msg),
    ar: 'رمز المقرر مستخدم بالفعل، يرجى اختيار رمز آخر.',
  },
  {
    test: (msg) => /cannot delete course while it has/i.test(msg),
    ar: 'لا يمكن حذف المقرر لوجود اختبارات أو أسئلة أو محاولات مرتبطة به.',
  },
  {
    test: (msg) => /cannot delete course while related records/i.test(msg),
    ar: 'لا يمكن حذف المقرر لوجود سجلات مرتبطة به.',
  },
  {
    test: (msg) => /course not found/i.test(msg),
    ar: 'المقرر غير موجود أو تم حذفه.',
  },
  {
    test: (msg) => /group .* already exists in this course/i.test(msg),
    ar: 'اسم المجموعة مستخدم بالفعل داخل هذا المقرر.',
  },
  {
    test: (msg) => /group name already exists in this course/i.test(msg),
    ar: 'اسم المجموعة مستخدم بالفعل داخل هذا المقرر.',
  },
  {
    test: (msg) => /cannot delete group while/i.test(msg),
    ar: 'لا يمكن حذف المجموعة قبل نقل أو إزالة الطلاب والاختبارات المرتبطة بها.',
  },
  {
    test: (msg) => /group does not belong to this course/i.test(msg),
    ar: 'لا يمكن ربط مجموعة تتبع مقررًا مختلفًا.',
  },
  {
    test: (msg) => /group not found/i.test(msg),
    ar: 'المجموعة غير موجودة داخل هذا المقرر.',
  },
  {
    test: (msg) => /student is already enrolled/i.test(msg),
    ar: 'الطالب مسجل بالفعل في هذا المقرر.',
  },
  {
    test: (msg) => /student is not enrolled/i.test(msg),
    ar: 'الطالب غير مسجل في هذا المقرر.',
  },
  {
    test: (msg) => /no account found for email/i.test(msg),
    ar: 'لا يوجد حساب مسجل بهذا البريد الإلكتروني.',
  },
  {
    test: (msg) => /only accounts with the student role/i.test(msg),
    ar: 'يمكن تسجيل الحسابات ذات دور الطالب فقط.',
  },
  {
    test: (msg) => /cannot enroll an inactive student/i.test(msg),
    ar: 'لا يمكن تسجيل حساب طالب غير نشط.',
  },
  {
    test: (msg) => /course code cannot be empty/i.test(msg),
    ar: 'رمز المقرر لا يمكن أن يكون فارغًا.',
  },
  {
    test: (msg) => /course title cannot be empty/i.test(msg),
    ar: 'اسم المقرر لا يمكن أن يكون فارغًا.',
  },
  {
    test: (msg) => /group name cannot be empty/i.test(msg),
    ar: 'اسم المجموعة لا يمكن أن يكون فارغًا.',
  },
  {
    test: (msg) => /positive integer is expected/i.test(msg),
    ar: 'المعرّف غير صالح، يجب أن يكون عددًا صحيحًا موجبًا.',
  },
  {
    test: (msg) => /numeric string is expected/i.test(msg),
    ar: 'المعرّف غير صالح، يرجى إدخال رقم صحيح.',
  },
  {
    test: (msg) => /do not have (access|permission)/i.test(msg),
    ar: 'ليس لديك صلاحية لتنفيذ هذا الإجراء.',
  },
  {
    test: (msg) => /email must be an email/i.test(msg),
    ar: 'يرجى إدخال بريد إلكتروني صحيح.',
  },
  {
    test: (msg) => /code must be longer than or equal to 2/i.test(msg),
    ar: 'يجب أن يتكون رمز المقرر من حرفين على الأقل.',
  },
  {
    test: (msg) => /title must be longer than or equal to 2/i.test(msg),
    ar: 'يجب أن يتكون اسم المقرر من حرفين على الأقل.',
  },
  {
    test: (msg) => /name must be longer than or equal to 2/i.test(msg),
    ar: 'يجب أن يتكون اسم المجموعة من حرفين على الأقل.',
  },
  {
    test: (msg) => /must be a string/i.test(msg),
    ar: 'القيمة المدخلة يجب أن تكون نصًا صحيحًا.',
  },
  {
    test: (msg) => /groupid must be/i.test(msg),
    ar: 'معرّف المجموعة غير صالح.',
  },
  {
    test: (msg) => /network error/i.test(msg),
    ar: 'تعذر الاتصال بالخادم، يرجى المحاولة لاحقًا.',
  },
];

export function formatCourseError(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) {
    return fallback;
  }

  const raw = error.message ?? '';
  const match = EXACT_OR_PATTERN_MESSAGES.find((entry) => entry.test(raw));
  if (match) {
    return match.ar;
  }

  switch (error.statusCode) {
    case 400:
      return 'البيانات المدخلة غير صالحة، يرجى التحقق والمحاولة مرة أخرى.';
    case 401:
      return 'انتهت جلسة الدخول، يرجى تسجيل الدخول مجددًا.';
    case 403:
      return 'ليس لديك صلاحية لتنفيذ هذا الإجراء.';
    case 404:
      return 'العنصر المطلوب غير موجود.';
    case 409:
      return 'لا يمكن تنفيذ العملية بسبب تعارض مع بيانات حالية.';
    default:
      return fallback;
  }
}
