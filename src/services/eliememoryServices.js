import { prisma } from "../config/db.js";

export const getElieMemory = async (userId) => {
  return prisma.elieMemoryProfile.findUnique({
    where: { userId },
  });
};

export const upsertElieMemory = async (userId, data) => {
  return prisma.elieMemoryProfile.upsert({
    where: { userId },
    create: { userId, ...data },
    update: { ...data },
  });
};



export const updateWeakAreas = async (userId, weakTopics, accuracy) => {

  const profile = await prisma.elieMemoryProfile.findUnique({
    where: { userId }
  });

  if (!profile) return;

  const mergedWeak = [...new Set([...profile.weakAreas, ...weakTopics])];

  let emotionalState = "Neutral";

  if (accuracy < 50) emotionalState = "Concerned";
  else if (accuracy < 75) emotionalState = "Motivating";
  else emotionalState = "Proud";

  await prisma.elieMemoryProfile.update({
    where: { userId },
    data: {
      weakAreas: mergedWeak,
      emotionalState,
      bondLevel: { increment: 1 }
    }
  });
};

