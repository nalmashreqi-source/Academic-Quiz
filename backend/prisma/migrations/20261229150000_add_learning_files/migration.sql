-- CreateTable
CREATE TABLE "LearningFile" (
    "id" SERIAL NOT NULL,
    "courseId" INTEGER NOT NULL,
    "uploadedById" INTEGER NOT NULL,
    "displayName" VARCHAR(255) NOT NULL,
    "storageKey" VARCHAR(512) NOT NULL,
    "mimeType" VARCHAR(128) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LearningFile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LearningFile_storageKey_key" ON "LearningFile"("storageKey");
CREATE INDEX "LearningFile_courseId_createdAt_idx" ON "LearningFile"("courseId", "createdAt");
CREATE INDEX "LearningFile_uploadedById_createdAt_idx" ON "LearningFile"("uploadedById", "createdAt");

-- AddForeignKey
ALTER TABLE "LearningFile" ADD CONSTRAINT "LearningFile_courseId_fkey"
  FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearningFile" ADD CONSTRAINT "LearningFile_uploadedById_fkey"
  FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
