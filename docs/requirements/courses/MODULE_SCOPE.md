# توثيق نطاق عمل فاطمة — Courses, Students & Groups
## 1. الهدف
إدارة المقررات وربط الطلاب الموجودين بالحسابات بالمقررات وتنظيمهم في مجموعات، وتوفير خدمة مشتركة للتحقق من أهلية الطالب للاختبار. هذا توثيق للجزء المنفذ وليس توثيقًا كاملاً لجميع وحدات Academia Quiz.
تم تحسين واجهات المقررات والطلاب الموجودة مسبقًا وإضافة واجهة المجموعات داخل تفاصيل المقرر، دون إعادة بناء لوحة التحكم أو تصميم واجهات باقي الوحدات.

## 2. الأدوار والصلاحيات
| الدور | الصلاحية |
|---|---|
| INSTRUCTOR | إنشاء مقرر باسمه، عرض مقرراته، تعديل وحذف وإدارة الطلاب والمجموعات لمقرراته فقط |
| ADMIN | إنشاء مقرر بمعرفه كمستخدم مصادق عليه، عرض جميع المقررات وإدارتها |
| STUDENT | عرض المقررات المسجل فيها وتفاصيلها المصرح بها؛ لا إدارة للمجموعات أو تسجيل الآخرين |
| Exams/Attempts | مستهلك مستقبلي لخدمة ExamEligibilityService؛ لا يُصوّر الربط الفعلي على أنه مكتمل |

التحقق من JWT وRoles وDTO ومعرفات الأعداد الصحيحة الموجبة يحصل في طبقة العرض؛ الملكية والتسجيل والمجموعة وقواعد التكرار تتحقق في حالات الاستخدام وقيود قاعدة البيانات.

## 3. نموذج البيانات
- User: حساب موجود مسبقًا مع دور وحالة نشاط. لا يُنشأ حساب جديد بواسطة التسجيل في المقرر.
- Course: رمز فريد، عنوان ووصف اختياري، instructorId، وتواريخ.
- Enrollment: الربط بين Course وUser؛ unique(courseId, studentId)؛ groupId اختياري.
- Group: تابع لمقرر واحد، اسم ووصف اختياري، تواريخ، unique(courseId,name) وunique(id,courseId).
- فهرس SQL يمنع تكرار أسماء المجموعات في نفس المقرر بعد تجاهل حالة الأحرف والمسافات الطرفية: LOWER(BTRIM(name)).
- علاقة Group مع Enrollment وExam: FK المركب (groupId,courseId) إلى Group(id,courseId). يمنع إسناد مجموعة إلى مقرر آخر. ON DELETE RESTRICT يمنع حذف المجموعة التابعة لها تسجيلات أو اختبارات.
- الطالب له مجموعة واحدة كحد أقصى داخل كل مقرر، ويمكن أن يكون دون مجموعة أو في مجموعة أخرى بمقرر مختلف.
- Exam.groupId = NULL يعني أن الاختبار يستهدف جميع المسجلين في المقرر؛ وإلا يحدد مجموعة واحدة.
- لا يوجد GroupMember مستقل في التنفيذ، ولا Course.status أو archivedAt أو workspaceId أو term في المخطط الحالي.
- Question وAttempt وExam موضحة في ERD فقط بالحقول اللازمة لحدود التكامل والحذف؛ باقي جداول الاختبارات ليست ضمن نطاق فاطمة.
- ملفات الترحيل المضافة: 20261229095000_add_course_groups و20261229102500_add_group_name_ci_unique_index.

## 4. وظائف API
البادئة /api. جميع المسارات تتطلب المصادقة. العمليات الإدارية تتطلب INSTRUCTOR أو ADMIN والتحقق من الملكية ما عدا الإنشاء حيث يتم تحديد instructorId من المستخدم الحالي.

| Method | Endpoint | الوظيفة | نجاح |
|---|---|---|---|
| GET | /api/courses | عرض المقررات المصرح بها | 200 |
| POST | /api/courses | إنشاء مقرر | 201 |
| GET | /api/courses/:courseId | تفاصيل مقرر | 200 |
| PATCH | /api/courses/:courseId | تحديث مقرر | 200 |
| DELETE | /api/courses/:courseId | حذف مقرر عبر الحذف المشروط | 204 |
| GET | /api/courses/:courseId/students | عرض الطلاب المسجلين | 200 |
| POST | /api/courses/:courseId/students | تسجيل حساب طالب موجود عبر email | 201 |
| DELETE | /api/courses/:courseId/students/:studentId | إزالة التسجيل فقط | 204 |
| GET | /api/courses/:courseId/groups | عرض المجموعات والأعداد | 200 |
| POST | /api/courses/:courseId/groups | إنشاء مجموعة | 201 |
| PATCH | /api/courses/:courseId/groups/:groupId | تعديل مجموعة | 200 |
| DELETE | /api/courses/:courseId/groups/:groupId | حذف مجموعة بلا تسجيلات أو اختبارات | 204 |
| PATCH | /api/courses/:courseId/students/:studentId/group | إسناد/نقل/إلغاء مجموعة عبر groupId (رقم أو null) | 200 |

أكواد الخطأ بحسب الحالة: 400 طلب غير صالح، 401 غير مصادق، 403 غير مخول، 404 مورد مفقود، 409 تعارض (مثل رمز مقرر أو تسجيل أو مجموعة مكررة أو وجود ارتباطات تمنع الحذف).

## 5. الحذف الآمن
DeleteCourseUseCase يتحقق من وجود المقرر وملكية المدرس أو صلاحيات ADMIN ثم يستدعي CourseRepository.deleteIfNoAssessments. داخل transaction في Prisma يتم قفل صف Course باستخدام FOR UPDATE، والتحقق من عدد الامتحانات والأسئلة والمحاولات ثم الحذف في نفس المعاملة إن لم توجد تلك التبعيات. بحسب PR #3، تم تحديد عزل ReadCommitted. الحذف المرفوض يتراجع ويعيد خطأ 409. قيد DB الخارجي يساهم في حماية العمليات المتزامنة؛ لا يعني ذلك أن جميع عمليات الحذف المباشرة خارج المستودع محمية، فالـ Cascade الأصلي بقي في قاعدة البيانات. لا تستخدم delete العادية بدلاً من المسار المشروط.
عند حذف المجموعة، يتحقق التطبيق من أعداد الطلاب والاختبارات، وقيد RESTRICT هو الحماية النهائية إذا تغيرت الارتباطات بالتزامن.
إزالة طالب من المقرر تحذف Enrollment وليس User.

## 6. معمارية المشروع
React/TypeScript -> shared API client -> NestJS Controllers/DTO/Guards -> Application Use Cases -> Domain repository interfaces -> Prisma implementations -> PostgreSQL. يعتمد Application على العقود، ويحقن AppModule التنفيذ الفعلي عن طريق رموز DI. يرجع المستودع الكيانات أو DTOs المحددة. يظهر Class Diagram مجموعة حالات الاستخدام في كتل مختصرة؛ ليست الكتل أصنافًا جامعة فعلية.
المكونات المرئية المعنية: CoursesPage, CourseDetailPage, CourseFormModal, CourseStudentsPanel, CourseGroupsPanel, GroupFormModal. تقوم CourseDetailPage بمشاركة حالة الطلاب والمجموعات وتحديثها مع حماية الاستجابة المتأخرة. لا تعد لوحة التحكم الجديدة عملاً منفذًا في هذا الجزء.

## 7. خدمة أهلية الاختبار
ExamEligibilityService تستخدم EnrollmentRepository وGroupRepository.
- examGroupId غير صالح أو ليس تابعًا للمقرر: GROUP_MISMATCH.
- غير مسجل: NOT_ENROLLED.
- مسجل في مجموعة أخرى أو بلا مجموعة في اختبار مخصص: WRONG_GROUP.
- مسجل في المقرر والاختبار عام أو مجموعته مطابقة: ELIGIBLE.
checkEligibility يعيد النتيجة؛ assertEligible يعيد Enrollment أو يرمي ForbiddenDomainException (403).
مستقبلاً تستدعى الخدمة من JoinExam أو StartAttempt بعد استخراج exam.courseId وexam.groupId من السجل الموثوق ومعرف الطالب من جلسة المصادقة. تبقى حالة الاختبار والوقت وحد المحاولات وحساب الطالب ضمن مسؤولية Exams/Auth.
انظر docs/api/exam-eligibility-contract.md. هذا العقد من نسخة الكود المرفقة، ووجود وحدة اختبارات في أحدث فرع مشترك لم يُتحقق منه هنا.

## 8. المتطلبات الأصلية والقرارات المعلقة
- الأرشفة والاستعادة وتعديل حساب الطالب وردت في وثيقة النطاق القديمة، لكنها غير منفذة في هذا الموديول. لا توصف بأنها مكتملة. ينبغي تأكيد أن الحذف المشروط وإدارة التسجيل كافيان مع قائدة الفريق.
- النموذج الحالي يدعم استهداف مجموعة واحدة أو جميع الطلاب، لا عدة مجموعات معًا. يحتاج أي طلب لعدة مجموعات إلى قرار مشترك.
- ترقيم FR في وثيقة المخططات القديمة مختلف عن ترقيم SRS الموجود في المستودع؛ مثل FR-06 هناك لإنشاء الاختبارات. لذلك تعتمد هذه الحزمة أسماء الوظائف وتترك ترقيم المتطلبات النهائي للنسخة المعتمدة من SRS. لا تغيّر SRS المشترك من طرف واحد.
- اعتماد PR #3 وربط الخدمة ثم الاختبارات المتكاملة في dev مسؤوليات مشتركة. لم يُتحقق من حالة الدمج بعد آخر صورة.

## 9. المصادر البرمجية
backend/prisma/schema.prisma وملفات migrations؛ backend/src/presentation/controllers/{courses,groups}.controller.ts؛ backend/src/application/use-cases/؛ backend/src/application/services/exam-eligibility.service.ts؛ backend/src/domain/entities/ وinterfaces/؛ backend/src/infrastructure/repositories/؛ frontend/src/features/courses/ وgroups/ وstudents/؛ docs/api/exam-eligibility-contract.md.
