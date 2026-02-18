import { GoogleGenAI } from "@google/genai";

export const expandDayAgent = async ({
  day,
  focusTitle,
  exam
}) => {

  const ai = new GoogleGenAI({
    apiKey: process.env.API_KEY
  });

  // const prompt = `
  // ROLE: Elite Academic Tutor.

  // TASK:
  // Create a detailed, high-yield study lesson.

  // DAY: ${day}
  // TOPIC: ${focusTitle}
  // EXAM: ${exam}

  // REQUIREMENTS:

  // 1. Use markdown formatting (## headers, **bold**, bullet points)
  // 2. Clear explanation of core concepts
  // 3. Include 1–2 solved examples (if applicable)
  // 4. Include a "Pro Tip" or mnemonic section
  // 5. Return ONLY markdown text. No JSON.
  // `;


const prompt = `
You are an Elite Academic Tutor.

Generate a structured, exam-focused study lesson in STRICT JSON format.

DAY: ${day}
TOPIC: ${focusTitle}
EXAM: ${exam}

Return strictly valid JSON in this EXACT structure:

{
  "title": "Day ${day}: ${focusTitle}",
  "exam": "${exam}",
  "introduction": "",
  "concept": "",
  "core_definitions": "",
  "applications": "",
  "solved_examples": [
  {
    "problem": "",
    "solution": ""
  }
]
  "pro_tip": "",
  "key_takeaways": []
}

IMPORTANT RULES:
- Return ONLY valid JSON.
- Do NOT include markdown.
- Do NOT include backticks.
- Do NOT include explanations.
- Do NOT change the JSON structure.
- Fill all fields properly.
`;




  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      temperature: 0.3
    }
  });

  const data =JSON.parse(response.text);
  return data;
};
