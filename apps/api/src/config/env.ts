import "dotenv/config";
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.string().default("http://localhost:5173"),
  GEMINI_API_KEY: z.string().optional().default(""),
  GEMINI_MODEL: z.string().optional().default("gemini-2.5-flash"),
  AI_MOCK_MODE: z
    .string()
    .optional()
    .default("false")
    .transform((v) => v === "true" || v === "1"),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(35000),
});

export type AppEnv = z.infer<typeof EnvSchema>;

export function loadEnv(overrides?: Partial<Record<string, string>>): AppEnv {
  const parsed = EnvSchema.safeParse({
    NODE_ENV: overrides?.NODE_ENV ?? process.env.NODE_ENV,
    API_PORT:
      overrides?.PORT ??
      overrides?.API_PORT ??
      (process.env.PORT || process.env.API_PORT || undefined),
    WEB_ORIGIN: overrides?.WEB_ORIGIN ?? process.env.WEB_ORIGIN,
    GEMINI_API_KEY: overrides?.GEMINI_API_KEY ?? process.env.GEMINI_API_KEY,
    GEMINI_MODEL: overrides?.GEMINI_MODEL ?? process.env.GEMINI_MODEL,
    AI_MOCK_MODE: overrides?.AI_MOCK_MODE ?? process.env.AI_MOCK_MODE,
    AI_TIMEOUT_MS: overrides?.AI_TIMEOUT_MS ?? process.env.AI_TIMEOUT_MS,
  });

  if (!parsed.success) {
    throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
  }
  return parsed.data;
}

export const env = loadEnv();

export function isMockMode(currentEnv: AppEnv = env): boolean {
  return currentEnv.AI_MOCK_MODE || !currentEnv.GEMINI_API_KEY.trim();
}
