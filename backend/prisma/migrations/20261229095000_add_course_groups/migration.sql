-- AlterTable
ALTER TABLE "Enrollment" ADD COLUMN     "groupId" INTEGER;

-- AlterTable
ALTER TABLE "Exam" ADD COLUMN     "groupId" INTEGER;

-- CreateTable
CREATE TABLE "Group" (
    "id" SERIAL NOT NULL,
    "courseId" INTEGER NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Group_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Group_courseId_id_idx" ON "Group"("courseId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Group_courseId_name_key" ON "Group"("courseId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Group_id_courseId_key" ON "Group"("id", "courseId");

-- CreateIndex
CREATE INDEX "Enrollment_courseId_groupId_idx" ON "Enrollment"("courseId", "groupId");

-- CreateIndex
CREATE INDEX "Exam_courseId_groupId_idx" ON "Exam"("courseId", "groupId");

-- AddForeignKey
ALTER TABLE "Group" ADD CONSTRAINT "Group_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_groupId_courseId_fkey" FOREIGN KEY ("groupId", "courseId") REFERENCES "Group"("id", "courseId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Exam" ADD CONSTRAINT "Exam_groupId_courseId_fkey" FOREIGN KEY ("groupId", "courseId") REFERENCES "Group"("id", "courseId") ON DELETE RESTRICT ON UPDATE CASCADE;
