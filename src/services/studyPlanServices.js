import prisma from "../config/prisma.js";

export const saveStudyPlan = async (userId, planData) => {
  return prisma.studyPlan.upsert({
    where: { userId },
    update: {
      planData,
      updatedAt: new Date()
    },
    create: {
      userId,
      planData
    }
  });
};
