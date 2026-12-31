import { createApp } from "./app.js";
import { env, isMockMode } from "./config/env.js";

const app = createApp();

app.listen(env.API_PORT, () => {
  const modeLabel = isMockMode(env) ? "mock (deterministic)" : `live (${env.GEMINI_MODEL})`;
  console.log(`BriefReady API listening on http://localhost:${env.API_PORT} [mode: ${modeLabel}]`);
});
