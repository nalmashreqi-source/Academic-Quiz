# Question Bank & Learning Files API

المسارات تحت البادئة `/api`:

| Method | Path | الصلاحية | الغرض |
|---|---|---|---|
| GET | `/questions?courseId=&search=` | INSTRUCTOR/ADMIN | عرض الأسئلة المملوكة للمقرر والبحث في النص |
| POST | `/questions` | INSTRUCTOR/ADMIN | إنشاء سؤال وخياراته في معاملة واحدة |
| GET | `/questions/:id` | INSTRUCTOR/ADMIN | عرض تفاصيل السؤال وخياراته |
| PATCH | `/questions/:id` | INSTRUCTOR/ADMIN | تعديل سؤال غير محمي |
| DELETE | `/questions/:id` | INSTRUCTOR/ADMIN | حذف سؤال غير مرتبط ببيانات محمية |
| GET | `/learning-files?courseId=` | INSTRUCTOR/ADMIN | عرض metadata الملفات للمقرر |
| POST | `/learning-files` | INSTRUCTOR/ADMIN | رفع multipart بحقل `courseId` وحقل `file` |
| GET | `/learning-files/:id/download` | INSTRUCTOR/ADMIN | تنزيل ملف خاص بعد التحقق من ملكية المقرر |

حماية السؤال تمنع التعديل والحذف إذا كان ضمن اختبار منشور أو توجد له إجابة سابقة. رفع الملفات محدود بـ10 MB ويتحقق من PDF/Word/PowerPoint عبر الامتداد وMIME والتوقيع الثنائي.
