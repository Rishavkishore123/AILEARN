-- CreateTable
CREATE TABLE "MissionTest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "studyPlanId" TEXT,
    "dayNumber" INTEGER NOT NULL,
    "questions" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MissionTest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MissionTestResult" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "missionTestId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "accuracy" DOUBLE PRECISION NOT NULL,
    "weakTopics" TEXT[],
    "userAnswers" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MissionTestResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MissionTest_userId_idx" ON "MissionTest"("userId");

-- CreateIndex
CREATE INDEX "MissionTestResult_userId_idx" ON "MissionTestResult"("userId");

-- AddForeignKey
ALTER TABLE "MissionTest" ADD CONSTRAINT "MissionTest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MissionTestResult" ADD CONSTRAINT "MissionTestResult_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
