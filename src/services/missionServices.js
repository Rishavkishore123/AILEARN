import { prisma } from "../config/db.js";
import { GoogleGenAI } from "@google/genai";
import { extractJson } from "../utils/extractJson.js";

export const generateMissionTestService = async ({
  userId,
  exam,
  topics,
  dayNumber,
  studyPlanId
}) => {

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
  ROLE: Elite Exam Architect for ${exam}.
  Generate 8-10 MCQs for topics:
  ${topics.join(", ")}

  Return JSON:
  {
    "qs": [
      {
        "q": "",
        "o": { "A": "", "B": "", "C": "", "D": "" },
        "a": "",
        "e": "",
        "t": "",
        "tag": ""
      }
    ]
  }
  `;

  const res = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: 0.3
    }
  });

  const data = extractJson(res.text);

  if (!data || !data.qs) {
    throw new Error("Invalid AI test output");
  }

  const missionTest = await prisma.missionTest.create({
    data: {
      userId,
      studyPlanId,
      dayNumber,
      questions: data.qs
    }
  });

  return missionTest;
};


export const submitMissionTestService = async ({
  userId,
  missionTestId,
  userAnswers
}) => {

  const test = await prisma.missionTest.findUnique({
    where: { id: missionTestId }
  });

  if (!test) throw new Error("Test not found");

  const questions = test.questions;

  let correct = 0;
  const weakTopics = new Set();

  questions.forEach((q, i) => {
    if (userAnswers[i] === q.a) correct++;
    else weakTopics.add(q.t);
  });

  const accuracy = (correct / questions.length) * 100;

  const result = await prisma.missionTestResult.create({
    data: {
      userId,
      missionTestId,
      score: accuracy,
      accuracy,
      weakTopics: Array.from(weakTopics),
      userAnswers
    }
  });

  return {
    accuracy,
    passed: accuracy >= 75,
    weakTopics: Array.from(weakTopics)
  };
};
