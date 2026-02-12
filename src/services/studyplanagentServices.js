import { prisma } from "../config/db.js";
import { GoogleGenAI } from "@google/genai";
import { extractJson } from "../utils/extractJson.js"; // ✅ IMPORT THIS

export const generateStudyPlanAgent = async ({
  userId,
  exam,
  type,
  topics,
  pace
}) => {

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  let analysisTopic = "";

  if (type === "custom") {
    analysisTopic = topics;
  } else {
    analysisTopic = `these topics to clear my backlog: ${topics.join(", ")}`;
  }

  const paceMap = {
    easy: "Assign ONLY 1 concept per day.",
    medium: "Assign 2-3 concepts per day.",
    fast: "Assign 4-5 concepts per day."
  };

  const paceInstruction = paceMap[pace] || paceMap.medium;

  // ========================
  // STEP 1 — DURATION AGENT
  // ========================

  const durationPrompt = `
  ROLE: Elite Academic Strategist.
  Estimate minimum days to master:
  "${analysisTopic}"

  ${paceInstruction}

  Return ONLY valid JSON:
  { "duration": number }
  `;

  const durationRes = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: durationPrompt,
    config: {
      responseMimeType: "application/json", // ✅ FORCE JSON
      temperature: 0.1
    }
  });

  const durationJSON = extractJson(durationRes.text);

  if (!durationJSON || !durationJSON.duration) {
    throw new Error("AI failed to return valid duration JSON");
  }

  const duration = Math.ceil(durationJSON.duration);

  // ========================
  // STEP 2 — PLAN AGENT
  // ========================

  const planPrompt = `
  ROLE: Elite Academic Planner.

  Create ${duration}-day study blueprint for:
  "${analysisTopic}"

  ${paceInstruction}

  Return ONLY valid JSON:
  {
    "days": [
      {
        "day": 1,
        "focus_title": "...",
        "study_material": "...",
        "test_focus_topics": []
      }
    ]
  }
  `;

  const planRes = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: planPrompt,
    config: {
      responseMimeType: "application/json", // ✅ FORCE JSON
      temperature: 0.3
    }
  });

  const planJSON = extractJson(planRes.text);

  if (!planJSON || !planJSON.days) {
    throw new Error("AI failed to return valid study plan JSON");
  }

  // deactivate old plans
  await prisma.studyPlan.updateMany({
    where: { userId, isActive: true },
    data: { isActive: false }
  });

  // store new plan
  const newPlan = await prisma.studyPlan.create({
    data: {
      userId,
      type,
      pace,
      duration,
      planData: planJSON,
      currentDay: 0,
      isActive: true
    }
  });

  return newPlan;
};
