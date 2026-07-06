import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = "gemini-2.5-flash";

const tryParse = (text) => {
  const cleaned = text.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
};

// Asks Gemini to respond with strict JSON. If the model returns malformed JSON
// (which happens occasionally with any LLM), retries once with a stricter
// instruction instead of throwing straight to a raw 500 error.
export const askGeminiJSON = async (prompt) => {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `${prompt}\n\nRespond with ONLY valid JSON. No markdown, no code fences, no preamble.`,
  });

  try {
    return tryParse(response.text);
  } catch (firstError) {
    const retryResponse = await ai.models.generateContent({
      model: MODEL,
      contents: `Your previous output was not valid JSON. Return ONLY a single valid JSON object, nothing else, no markdown fences, matching this request:\n\n${prompt}`,
    });

    try {
      return tryParse(retryResponse.text);
    } catch (secondError) {
      const err = new Error("AI response could not be parsed as JSON after retrying. Please try again.");
      err.statusCode = 502;
      throw err;
    }
  }
};
