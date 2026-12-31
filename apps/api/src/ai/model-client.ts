import type { ZodType, ZodTypeDef } from "zod";
import { getGeminiClient } from "../config/ai-client.js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/error-handler.js";

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  return trimmed;
}

function mapProviderError(err: unknown): AppError {
  const message = err instanceof Error ? err.message : "";
  const lower = message.toLowerCase();

  if (lower.includes("timeout") || lower.includes("aborted")) {
    return new AppError(
      504,
      "AI_TIMEOUT",
      "The AI provider took too long to respond. Please try again."
    );
  }
  if (lower.includes("429") || lower.includes("rate limit") || lower.includes("quota")) {
    return new AppError(
      429,
      "AI_RATE_LIMIT",
      "The AI provider rate limit was reached. Please wait a moment and try again."
    );
  }
  return new AppError(
    502,
    "AI_PROVIDER_ERROR",
    "The AI provider could not complete the request. Please try again or enable AI_MOCK_MODE."
  );
}

export interface GenerateJsonOptions<T> {
  prompt: string;
  schema: ZodType<T, ZodTypeDef, unknown>;
  generateRaw?: (prompt: string) => Promise<string>;
}

/**
 * Calls the configured Gemini model requesting JSON output, validates with Zod,
 * and retries ONCE with validation errors if the output is malformed.
 */
export async function generateValidatedJson<T>({
  prompt,
  schema,
  generateRaw,
}: GenerateJsonOptions<T>): Promise<T> {
  const invokeModel =
    generateRaw ??
    (async (currentPrompt: string): Promise<string> => {
      const client = getGeminiClient();
      if (!client) {
        throw new AppError(
          503,
          "AI_NOT_CONFIGURED",
          "GEMINI_API_KEY is not configured. Set GEMINI_API_KEY or enable AI_MOCK_MODE=true."
        );
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), env.AI_TIMEOUT_MS);

      try {
        const response = await client.models.generateContent({
          model: env.GEMINI_MODEL,
          contents: currentPrompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        });
        const text = response.text;
        if (!text || !text.trim()) {
          throw new AppError(502, "AI_EMPTY_RESPONSE", "The AI provider returned an empty response.");
        }
        return text;
      } catch (err) {
        if (err instanceof AppError) throw err;
        throw mapProviderError(err);
      } finally {
        clearTimeout(timer);
      }
    });

  let lastErrorSummary = "Invalid JSON response.";

  for (let attempt = 0; attempt < 2; attempt++) {
    const activePrompt =
      attempt === 0
        ? prompt
        : `${prompt}\n\nYour previous output failed validation with these errors:\n${lastErrorSummary}\nReturn ONLY corrected JSON matching the schema. Do not include markdown fences or commentary.`;

    const raw = await invokeModel(activePrompt);
    const cleaned = extractJsonText(raw);

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(cleaned);
    } catch {
      lastErrorSummary = "Response was not valid JSON.";
      continue;
    }

    const validated = schema.safeParse(parsedJson);
    if (validated.success) {
      return validated.data;
    }

    lastErrorSummary = validated.error.issues
      .slice(0, 6)
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
  }

  throw new AppError(
    502,
    "AI_OUTPUT_INVALID",
    "The AI response did not match the expected structure after retry. Your original request has been preserved."
  );
}
