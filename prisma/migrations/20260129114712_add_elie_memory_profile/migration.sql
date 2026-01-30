-- CreateTable
CREATE TABLE "ElieMemoryProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "nickname" TEXT,
    "learningStyle" TEXT NOT NULL DEFAULT 'Adaptive',
    "weakAreas" TEXT[],
    "strongAreas" TEXT[],
    "emotionalState" TEXT NOT NULL DEFAULT 'Neutral',
    "bondLevel" INTEGER NOT NULL DEFAULT 1,
    "keyFacts" TEXT[],
    "lastInteractionSummary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ElieMemoryProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ElieMemoryProfile_userId_key" ON "ElieMemoryProfile"("userId");

-- AddForeignKey
ALTER TABLE "ElieMemoryProfile" ADD CONSTRAINT "ElieMemoryProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
