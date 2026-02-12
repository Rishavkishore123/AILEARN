/*
  Warnings:

  - You are about to drop the `ExamResult` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `duration` to the `StudyPlan` table without a default value. This is not possible if the table is not empty.
  - Added the required column `pace` to the `StudyPlan` table without a default value. This is not possible if the table is not empty.
  - Added the required column `type` to the `StudyPlan` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "ExamResult" DROP CONSTRAINT "ExamResult_userId_fkey";

-- DropForeignKey
ALTER TABLE "StudyPlan" DROP CONSTRAINT "StudyPlan_userId_fkey";

-- DropIndex
DROP INDEX "StudyPlan_userId_key";

-- AlterTable
ALTER TABLE "StudyPlan" ADD COLUMN     "duration" INTEGER NOT NULL,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "pace" TEXT NOT NULL,
ADD COLUMN     "type" TEXT NOT NULL;

-- DropTable
DROP TABLE "ExamResult";

-- AddForeignKey
ALTER TABLE "StudyPlan" ADD CONSTRAINT "StudyPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
