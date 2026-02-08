import { GoogleGenAI, Type } from "@google/genai";
import { bufferToBase64 } from "../utils/scanutilsImage.js";
import { extractJson } from "../utils/extractJson.js";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const runScanAgent = async ({ fileBuffer, mimeType, exam, targetYear }) => {

  // 1️⃣ PERCEPTION
  const base64Data = bufferToBase64(fileBuffer);

  // 2️⃣ AGENT PROMPT (YOUR EXACT LOGIC)
  const prompt = `
ROLE: Chief Trend Analyst for ${exam} ${targetYear}.
TASK: Analyze the image based on 10 years of PYQ trends.

ALGORITHM:
1. Validate if study material.
2. Extract topic + trend explanation.
3. Brain glue (analogy + mnemonic).
4. PYQ archive with exact years.
5. Predict 3 high-probability questions.

CRITICAL:
Return ONLY valid JSON.
`;

  // 3️⃣ RESPONSE SCHEMA
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      valid: { type: Type.BOOLEAN },
      reason: { type: Type.STRING },
      summary: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          explanation: { type: Type.STRING },
          key_takeaways: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      },
      brain_glue: {
        type: Type.OBJECT,
        properties: {
          analogy: { type: Type.STRING },
          mnemonic: { type: Type.STRING },
          visual_hook: { type: Type.STRING }
        }
      },
      pyqs: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            year: { type: Type.STRING },
            question: { type: Type.STRING },
            answer: { type: Type.STRING },
            type: { type: Type.STRING }
          }
        }
      },
      ai_predictions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            probability: { type: Type.STRING },
            logic: { type: Type.STRING },
            question: { type: Type.STRING },
            answer: { type: Type.STRING }
          }
        }
      }
    },
    required: ["valid"]
  };

  // 4️⃣ TOOL USAGE (Gemini)
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema,
      temperature: 0.3,
      maxOutputTokens: 8192
    }
  });

  // 5️⃣ VALIDATION
  const parsed = extractJson(response.text);

  if (!parsed) {
    return {
      valid: false,
      reason: "Invalid AI response"
    };
  }

  return parsed;
};
