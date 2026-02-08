export const extractJson = (text) => {
  if (!text || typeof text !== "string") return null;

  try {
    // Case 1: JSON inside ```json ``` block
    const codeBlockMatch = text.match(/```json([\s\S]*?)```/);
    if (codeBlockMatch) {
      return JSON.parse(codeBlockMatch[1].trim());
    }

    // Case 2: Raw JSON object somewhere in text
    const firstBrace = text.indexOf("{");
    const lastBrace = text.lastIndexOf("}");

    if (firstBrace !== -1 && lastBrace !== -1) {
      const jsonString = text.slice(firstBrace, lastBrace + 1);
      return JSON.parse(jsonString);
    }

    return null;
  } catch (err) {
    console.error("JSON extraction failed:", err.message);
    return null;
  }
};

// export const bufferToBase64 = (buffer) =>
//   buffer.toString("base64");

