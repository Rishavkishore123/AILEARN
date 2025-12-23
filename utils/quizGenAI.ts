
import { GoogleGenAI, Type, Schema, Content } from "@google/genai";
import { extractJson } from "./json";

// --- CONFIGURATION ---
const API_KEY = process.env.API_KEY;

// --- INTERFACES ---
export interface QuizConfig {
    exam: 'NEET' | 'JEE' | 'Foundation';
    targetYear: string; // e.g. "2026"
    difficulty: 'Trend-Based' | 'Hard' | 'Medium' | 'Easy';
    sourceType: 'text' | 'pdf' | 'video';
    topic?: string;
    mode?: 'full_mock' | 'targeted';
    numQuestions?: number;
}

export interface GeneratedQuestion {
    id: string;
    question: string;
    options: { A: string; B: string; C: string; D: string };
    answer: 'A' | 'B' | 'C' | 'D';
    explanation: string;
    tag: string; // e.g., "Level 1", "Pythagorean Application", "High Yield"
    difficulty: string;
    diagramDescription?: string; // For Physics/Hard questions
    questionType?: 'MCQ' | 'INTEGER'; // JEE Support
}

export interface QuizGenerationResult {
    questions: GeneratedQuestion[];
    metadata: {
        title: string;
        summary: string;
        focusArea: string;
    };
    logs: string[]; // For UI visualization
}

// --- CORE GENERATOR ---
export const generateQuizFromContext = async (
    content: string | { mimeType: string; data: string }, 
    config: QuizConfig,
    onLog?: (log: string) => void
): Promise<QuizGenerationResult> => {
    
    if (!API_KEY) throw new Error("API Key missing. Cannot initialize Neural Engine.");
    const ai = new GoogleGenAI({ apiKey: API_KEY });

    if (onLog) onLog("Initializing Agentic Workflow (Gemini 2.5)...");

    let questionCountInstruction = "Generate 10-15 high-quality questions.";
    if (config.mode === 'full_mock') {
        questionCountInstruction = "Generate 50+ questions covering the full scope.";
    } else if (config.numQuestions) {
        questionCountInstruction = `Generate exactly ${config.numQuestions} questions.`;
    }

    const systemInstruction = `
    ROLE: Elite Exam Architect for India's Competitive Exams (${config.exam}).
    TARGET: ${config.targetYear} Aspirants.
    
    PROTOCOL:
    1. **Deep Analysis**: Analyze the input material. Ignore fluff. Focus on core concepts.
    2. **Trend Mapping**: Correlate extracted concepts with last 10 years of PYQ trends.
    3. **Question Design**: Create questions that test *understanding*, not just recall.
       - Avoid generic questions.
       - Use "Rank Decider" difficulty for at least 20% of questions.
    `;

    // 1. STEP 1: UPLOAD & ANALYZE (Cognitive Step)
    if (onLog) onLog(`AGENT: Ingesting ${config.sourceType.toUpperCase()} content...`);
    
    const userContentParts = [];
    if (typeof content === 'string') {
        userContentParts.push({ text: `SOURCE MATERIAL:\n"${content.substring(0, 100000)}"` });
    } else {
        userContentParts.push({ inlineData: { mimeType: content.mimeType, data: content.data } });
        userContentParts.push({ text: `SOURCE MATERIAL: Attached ${config.sourceType}.` });
    }

    const analysisPrompt = `
    TASK 1: ANALYZE.
    - Identify the top 5 "High Yield" topics in this material for ${config.exam}.
    - Assess the difficulty level required for ${config.targetYear}.
    - Output a brief strategic summary of how you will design the quiz.
    `;
    userContentParts.push({ text: analysisPrompt });

    const analysisContents: Content[] = [{ role: 'user', parts: userContentParts }];

    if (onLog) onLog("AGENT: Analyzing concept density and exam trends...");
    
    const analysisResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: analysisContents,
        config: { systemInstruction, temperature: 0.2 }
    });

    const analysisText = analysisResponse.text || "Analysis complete.";
    if (onLog) onLog(`AGENT: Analysis Complete. Strategy: ${analysisText.substring(0, 50)}...`);

    // 2. STEP 2: GENERATE JSON (Structured Output Step)
    if (onLog) onLog("AGENT: Synthesizing questions based on analysis...");

    const jsonPrompt = `
    TASK 2: GENERATE QUIZ JSON.
    Based on your analysis, generate the quiz now.
    
    CONFIG:
    - Count: ${questionCountInstruction}
    - Difficulty: ${config.difficulty}
    - Topic Context: ${config.topic || 'Derived from content'}
    
    SCHEMA RULES:
    - Return ONLY valid JSON.
    `;

    const generationContents: Content[] = [
        ...analysisContents,
        { role: 'model', parts: [{ text: analysisText }] },
        { role: 'user', parts: [{ text: jsonPrompt }] }
    ];

    const responseSchema: Schema = {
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
                            properties: { A: { type: Type.STRING }, B: { type: Type.STRING }, C: { type: Type.STRING }, D: { type: Type.STRING } },
                            required: ["A", "B", "C", "D"]
                        },
                        a: { type: Type.STRING },
                        e: { type: Type.STRING },
                        tag: { type: Type.STRING },
                        d: { type: Type.STRING },
                        dia: { type: Type.STRING, nullable: true },
                        type: { type: Type.STRING, nullable: true }
                    },
                    required: ["q", "o", "a", "e", "tag", "d"]
                }
            }
        },
        required: ["metadata", "questions"]
    };

    const quizResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: generationContents,
        config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: responseSchema,
            maxOutputTokens: 8192
        }
    });

    if (onLog) onLog("AGENT: JSON Payload constructed. Validating...");

    const rawJson = extractJson(quizResponse.text);
    
    if (!rawJson || !rawJson.questions) {
        console.error("Quiz Gen Failure - Raw Response:", quizResponse.text);
        const finishReason = quizResponse?.candidates?.[0]?.finishReason;
        if (finishReason && finishReason !== 'STOP') {
             throw new Error(`Generation stopped by AI (${finishReason}). This could be due to safety filters or a problem with the source content.`);
        }
        throw new Error("Neural generation produced invalid structure or was empty.");
    }

    // 3. MAP TO INTERNAL INTERFACE
    const mappedQuestions: GeneratedQuestion[] = rawJson.questions.map((q: any, idx: number) => ({
        id: `gen-${Date.now()}-${idx}`,
        question: q.q,
        options: q.o || { A: "N/A", B: "N/A", C: "N/A", D: "N/A" }, 
        answer: q.a,
        explanation: q.e,
        tag: q.tag || "High Yield",
        difficulty: q.d || config.difficulty,
        diagramDescription: q.dia || null,
        questionType: q.type || 'MCQ'
    }));

    return {
        questions: mappedQuestions,
        metadata: rawJson.metadata || { title: "Generated Quiz", summary: "Trend analysis complete.", focusArea: "General" },
        logs: ["Visuals Analyzed.", "Trend Pattern Matched.", "Questions Predicted."]
    };
};