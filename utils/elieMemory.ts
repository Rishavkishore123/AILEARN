import { GoogleGenAI, Type } from "@google/genai";
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "../components/firebaseConfig";
import { extractJson } from "./json";

const API_KEY = process.env.API_KEY;

export interface ElieMemoryProfile {
    nickname?: string;
    learningStyle: string; // e.g., "Visual", "Needs Analogies", "Strict"
    weakAreas: string[];
    strongAreas: string[];
    emotionalState: string; // e.g., "Anxious", "Confident"
    bondLevel: number; // 1-10
    keyFacts: string[]; // e.g., "Wants to be a doctor", "Likes anime"
    lastInteractionSummary: string;
}

const DEFAULT_MEMORY: ElieMemoryProfile = {
    learningStyle: "Adaptive",
    weakAreas: [],
    strongAreas: [],
    emotionalState: "Neutral",
    bondLevel: 1,
    keyFacts: [],
    lastInteractionSummary: "First meeting."
};

/**
 * Fetches the student's "Neural Profile" from Firestore.
 */
export const fetchElieMemory = async (db: any, userId: string): Promise<ElieMemoryProfile> => {
    if (!db || !userId) return DEFAULT_MEMORY;
    try {
        const docRef = doc(db, "users", userId, "ai_profile", "elie_memory");
        const snap = await getDoc(docRef);
        if (snap.exists()) {
            return { ...DEFAULT_MEMORY, ...snap.data() };
        }
        return DEFAULT_MEMORY;
    } catch (e) {
        console.error("Failed to fetch Elie memory:", e);
        return DEFAULT_MEMORY;
    }
};

/**
 * The "Self-Training" Function.
 * Analyzes the recent conversation and updates the student's profile.
 */
export const trainElie = async (
    db: any, 
    userId: string, 
    currentMemory: ElieMemoryProfile, 
    recentChatLog: { role: string, text: string }[]
) => {
    if (!API_KEY || !db || !userId || recentChatLog.length < 2) return;

    console.log("🧠 Elie is training on recent interaction...");

    const ai = new GoogleGenAI({ apiKey: API_KEY });

    // 1. Construct the Meta-Cognition Prompt
    const trainingPrompt = `
    ROLE: You are the "Subconscious Mind" of Elie, an advanced AI Tutor.
    TASK: Analyze the recent conversation with the student and UPDATE their psychometric and academic profile.
    
    CURRENT PROFILE:
    ${JSON.stringify(currentMemory)}

    RECENT CONVERSATION LOG:
    ${recentChatLog.map(m => `${m.role.toUpperCase()}: ${m.text}`).join('\n')}

    GOAL:
    1. **Concept Mastery Analysis**: Identify topics where the student struggled to answer verification questions. Mark these in 'weakAreas'.
    2. **Retention Check**: Identify topics where the student showed deep understanding and answered correctly. Mark these in 'strongAreas'.
    3. Detect 'learningStyle' preferences (e.g., did they need repeated explanations? did visual analogies work?).
    4. Update 'bondLevel' (1-10) based on engagement.
    5. Extract 'keyFacts' (personal details, goals).
    6. Summarize the interaction, highlighting concepts that need REINFORCEMENT in the next session.

    CRITICAL INSTRUCTION: Your response MUST be a single, valid JSON object and nothing else. Do not wrap it in markdown. Do not add any conversational text before or after the JSON.
    `;

    const responseSchema = {
        type: Type.OBJECT,
        properties: {
            nickname: { type: Type.STRING },
            learningStyle: { type: Type.STRING },
            weakAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
            strongAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
            emotionalState: { type: Type.STRING },
            bondLevel: { type: Type.NUMBER },
            keyFacts: { type: Type.ARRAY, items: { type: Type.STRING } },
            lastInteractionSummary: { type: Type.STRING }
        }
    };

    try {
        // 2. Generate New Profile
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: trainingPrompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: responseSchema,
                temperature: 0.2 // Low temp for factual extraction
            }
        });

        const newMemory = extractJson(response.text);

        if (newMemory) {
            // 3. Save to Firestore (The "Long Term Memory")
            const docRef = doc(db, "users", userId, "ai_profile", "elie_memory");
            await setDoc(docRef, {
                ...newMemory,
                lastUpdated: serverTimestamp()
            }, { merge: true });
            console.log("✅ Elie training complete. Memory updated.");
        }

    } catch (e) {
        console.error("Elie training failed:", e);
    }
};