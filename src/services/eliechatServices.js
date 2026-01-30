import { prisma } from "../config/db.js";
import { elieAI } from "../config/elieAI.js";
import { buildPrompt } from "../utils/promptBuilder.js";

export const chatWithElie = async (userId, message) => {
  // 1. Save user message
  await prisma.elieChatMessage.create({
    data: {
      userId,
      role: "user",
      message,
    },
  });

  // 2. Fetch memory
  const memory = await prisma.elieMemoryProfile.findUnique({
    where: { userId },
  });

  // 3. Fetch recent messages
  const history = await prisma.elieChatMessage.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    take: 10,
  });

  // 4. Build AI prompt
  const prompt = buildPrompt(memory, history, message);

  // 5. Call Elie (Gemini)
  const response = await elieAI.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  const reply = response.text;

  // 6. Save Elie reply
  await prisma.elieChatMessage.create({
    data: {
      userId,
      role: "elie",
      message: reply,
    },
  });

  return reply;
};
