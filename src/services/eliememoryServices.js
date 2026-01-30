import { prisma } from "../config/prisma.js";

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
