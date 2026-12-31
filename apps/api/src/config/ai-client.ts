import { GoogleGenAI } from "@google/genai";
import { env, isMockMode, type AppEnv } from "./env.js";

let cachedClient: GoogleGenAI | null = null;
let cachedKey = "";

export function getGeminiClient(currentEnv: AppEnv = env): GoogleGenAI | null {
  if (isMockMode(currentEnv)) {
    return null;
  }
  if (!cachedClient || cachedKey !== currentEnv.GEMINI_API_KEY) {
    cachedClient = new GoogleGenAI({ apiKey: currentEnv.GEMINI_API_KEY });
    cachedKey = currentEnv.GEMINI_API_KEY;
  }
  return cachedClient;
}
