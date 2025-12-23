// /utils/json.ts

/**
 * A robust function to extract and parse a JSON object or array from a string.
 * It handles strings that are direct JSON, or JSON wrapped in markdown code blocks,
 * and even cases with leading/trailing text.
 * @param text The raw string from the AI model response.
 * @returns The parsed JavaScript object/array, or null if parsing fails.
 */
export function extractJson(text: string): any {
    if (!text || typeof text !== 'string') {
        console.warn("extractJson received invalid input:", text);
        return null;
    }

    // 1. Try to find JSON within markdown code blocks (e.g., ```json ... ```)
    const markdownMatch = text.match(/```json\n([\s\S]*?)\n```/);
    if (markdownMatch && markdownMatch[1]) {
        try {
            return JSON.parse(markdownMatch[1]);
        } catch (e) {
            console.error("Failed to parse JSON from markdown block, falling through:", e);
        }
    }

    // 2. Fallback to finding the first '{' or '[' and the last '}' or ']'
    const firstBrace = text.indexOf('{');
    const firstBracket = text.indexOf('[');
    
    if (firstBrace === -1 && firstBracket === -1) {
        // No JSON object or array found at all.
        return null;
    }

    const startIndex = (firstBrace === -1) 
        ? firstBracket 
        : (firstBracket === -1) 
            ? firstBrace 
            : Math.min(firstBrace, firstBracket);
    
    const lastBrace = text.lastIndexOf('}');
    const lastBracket = text.lastIndexOf(']');
    const endIndex = Math.max(lastBrace, lastBracket);

    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
        const jsonString = text.substring(startIndex, endIndex + 1);
        try {
            return JSON.parse(jsonString);
        } catch (e) {
            console.warn("Parsing sliced string failed, falling back to final attempt.", e);
        }
    }

    // 3. Last resort: try to parse the whole trimmed text directly.
    // This can succeed if the string is almost-pure JSON with just whitespace.
    try {
        return JSON.parse(text.trim());
    } catch (e) {
        console.error("Final attempt to parse original text also failed:", text, e);
        return null;
    }
}