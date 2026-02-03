import { GoogleGenAI, Type } from "@google/genai";
import { extractJson } from "../utils/extractJson.js";

const API_KEY = process.env.API_KEY;

export const generateQuizFromContext = async (
  content,
  config,
  onLog
) => {
  if (!API_KEY) throw new Error("API Key missing. Cannot initialize Neural Engine.");

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  onLog?.("Initializing Agentic Workflow (Gemini 2.5)...");

  let questionCountInstruction = "Generate 10-15 high-quality questions.";
  if (config.mode === "full_mock") {
    questionCountInstruction = "Generate 50+ questions covering the full scope.";
  } else if (config.numQuestions) {
    questionCountInstruction = `Generate exactly ${config.numQuestions} questions.`;
  }

  const systemInstruction = `
ROLE: Elite Exam Architect for India's Competitive Exams (${config.exam})
TARGET: ${config.targetYear}

PROTOCOL:
1. Deep Analysis of source material
2. PYQ trend mapping (10 years)
3. Conceptual + rank-decider questions
`;

  // ---------- STEP 1: ANALYSIS ----------
  onLog?.(`AGENT: Ingesting ${config.sourceType.toUpperCase()} content...`);

  const userContentParts = [];

  if (typeof content === "string") {
    userContentParts.push({
      text: `SOURCE MATERIAL:\n"${content.substring(0, 100000)}"`
    });
  } else {
    userContentParts.push({
      inlineData: {
        mimeType: content.mimeType,
        data: content.data
      }
    });
    userContentParts.push({
      text: `SOURCE MATERIAL: Attached ${config.sourceType}.`
    });
  }

  userContentParts.push({
    text: `
TASK 1: ANALYZE
- Identify top 5 high-yield topics
- Decide difficulty for ${config.targetYear}
- Strategy summary
`
  });

  const analysisResponse = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: "user", parts: userContentParts }],
    config: { systemInstruction, temperature: 0.2 }
  });

  const analysisText = analysisResponse.text || "Analysis complete.";

  onLog?.(`AGENT: Analysis done → ${analysisText.slice(0, 60)}...`);

  // ---------- STEP 2: QUIZ GENERATION ----------
  onLog?.("AGENT: Generating quiz JSON...");

  const quizResponse = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      { role: "user", parts: userContentParts },
      { role: "model", parts: [{ text: analysisText }] },
      {
        role: "user",
        parts: [{
          text: `
TASK 2: GENERATE QUIZ JSON
Count: ${questionCountInstruction}
Difficulty: ${config.difficulty}
Topic: ${config.topic || "Derived from content"}

Return ONLY valid JSON.
`
        }]
      }
    ],
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          metadata: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              focusArea: { type: Type.STRING }
            },
            required: ["title", "summary", "focusArea"]
          },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                q: { type: Type.STRING },
                o: {
                  type: Type.OBJECT,
                  properties: {
                    A: { type: Type.STRING },
                    B: { type: Type.STRING },
                    C: { type: Type.STRING },
                    D: { type: Type.STRING }
                  }
                },
                a: { type: Type.STRING },
                e: { type: Type.STRING },
                f: {type:Type.STRING},
                tag: { type: Type.STRING },
                d: { type: Type.STRING }
              },
              required: ["q", "o", "a", "e", "f", "tag", "d"]
            }
          }
        },
        required: ["metadata", "questions"]
      },
      maxOutputTokens: 8192
    }
  });

  const rawJson = extractJson(quizResponse.text);

  if (!rawJson?.questions) {
    throw new Error("Invalid AI response structure.");
  }

  const mappedQuestions = rawJson.questions.map((q, idx) => ({
    id: `gen-${Date.now()}-${idx}`,
    question: q.q,
    options: q.o,
    answer: q.a,
    explanation: q.e,
    formula:q.f,
    tag: q.tag,
    difficulty: q.d,
    diagramDescription: q.dia || null,
    questionType: q.type || "MCQ"
  }));

  return {
    questions: mappedQuestions,
    metadata: rawJson.metadata,
    logs: ["Analysis done", "Trend matched", "Quiz generated"]
  };
};
