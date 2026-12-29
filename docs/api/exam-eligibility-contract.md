# عقد التكامل: التحقق من أهلية الطالب للاختبار (`ExamEligibilityService`)

لا يوجد حاليًا موديول للاختبارات (`Exams`) في هذا المستودع. يوفر موديول **Courses, Students & Groups** خدمة قابلة لإعادة الاستخدام ومصدَّرة من `AppModule`:

- **المسار:** `backend/src/application/services/exam-eligibility.service.ts`
- **الاعتماديات:** `ENROLLMENT_REPOSITORY` و`GROUP_REPOSITORY` فقط (بدون أي ربط مع موديول `Exams`).

## الواجهة البرمجية

```ts
export interface ExamEligibilityInput {
  courseId: number;
  studentId: number;
  examGroupId: number | null; // null = الاختبار متاح لجميع طلاب المقرر
}

export type ExamEligibilityReason =
  | 'ELIGIBLE'
  | 'NOT_ENROLLED'
  | 'WRONG_GROUP'
  | 'GROUP_MISMATCH';

export interface ExamEligibilityResult {
  eligible: boolean;
  reason: ExamEligibilityReason;
  enrollmentId?: number;
  studentGroupId?: number | null;
}
```

### الدوال المتاحة
1. `checkEligibility(input: ExamEligibilityInput): Promise<ExamEligibilityResult>`
   - ترجع `{ eligible: true, reason: 'ELIGIBLE', enrollmentId, studentGroupId }` عندما يكون الطالب مسجلًا في `courseId`، وإما أن يكون `examGroupId === null` أو يطابق `enrollment.groupId`.
   - ترجع `GROUP_MISMATCH` (Fail-Closed) إذا لم تنتمِ المجموعة المحددة إلى نفس المقرر.
   - ترجع `NOT_ENROLLED` إذا لم يكن الطالب مسجلًا في المقرر.
   - ترجع `WRONG_GROUP` إذا كان الطالب مسجلًا لكنه في مجموعة أخرى أو بدون مجموعة.

2. `assertEligible(input: ExamEligibilityInput): Promise<Enrollment>`
   - تتحقق وتعيد كائن `Enrollment` عند الأهلية، أو ترمي `ForbiddenDomainException` (`403 Forbidden`) عند عدم الأهلية.

## طريقة الربط من موديول الاختبارات لاحقًا

في Use Case دخول الاختبار / بدء المحاولة (`JoinExam` / `StartAttempt`):

```ts
await this.examEligibility.assertEligible({
  courseId: exam.courseId,
  studentId: currentUser.sub,
  examGroupId: exam.groupId,
});
```

## قيود قاعدة البيانات الداعمة
- `Exam.groupId` اختياري (`NULL` = لجميع طلاب المقرر).
- `Enrollment.groupId` اختياري (طالب واحد في مجموعة واحدة كحد أقصى داخل المقرر).
- مفتاح أجنبي مركّب `(groupId, courseId) -> Group(id, courseId)` مع `ON DELETE RESTRICT` يضمن منع ربط مجموعة بمقرر مختلف ومنع حذف مجموعة مرتبطة بطلاب أو اختبارات.

## حدود المسؤولية مع موديول `Exams`
تتحقق `ExamEligibilityService` فقط من التسجيل في المقرر ومطابقة المجموعة (مع Fail-Closed لأي `examGroupId` غير صالح أو خارج المقرر). يبقى على موديول `Exams` التحقق من:
- حالة الاختبار (`PUBLISHED`) ونطاق الإتاحة الزمني (`startsAt` / `endsAt`).
- سياسة عدد المحاولات (`maxAttempts`).
- حالة حساب الطالب (`User.isActive`) على مستوى المصادقة/الدخول.
