import { GoogleGenAI } from "@google/genai";

if (!process.env.API_KEY) {
  throw new Error("API_KEY is missing");
}

export const elieAI = new GoogleGenAI({
  apiKey: process.env.API_KEY,
});
