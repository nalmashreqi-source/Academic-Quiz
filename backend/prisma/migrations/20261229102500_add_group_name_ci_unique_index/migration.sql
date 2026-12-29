-- Enforce case-insensitive and trimmed group name uniqueness per course.
CREATE UNIQUE INDEX "Group_courseId_lower_name_key" ON "Group" ("courseId", LOWER(BTRIM("name")));
