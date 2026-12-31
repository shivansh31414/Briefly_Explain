# BriefReady

BriefReady transforms an informal client project request into an evidence-backed, editable project brief while strictly separating **Confirmed** facts, **Unclear** wording, **Missing** decisions, **Suggested** options, and **User-approved** decisions.

## Project Structure

- `packages/shared` — Shared Zod schemas, enums, and inferred TypeScript types.
- `apps/api` — Stateless Express + TypeScript API with `@google/genai` Gemini client, deterministic mock analyser, evidence/graph validators, security middleware, and Vitest tests.
- `apps/web` — React + TypeScript + Vite + Tailwind CSS + React Flow (`@xyflow/react`) workspace with browser `localStorage` persistence and Markdown/JSON/Print-to-PDF exports.

## Prerequisites

- Node.js 20+ (tested on Node 24)
- npm 10+

## Installation

```bash
npm install
```

Copy `.env.example` to `.env` if you want to customize settings:

```bash
cp .env.example .env
```

### Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | Environment (`development`, `test`, `production`) |
| `API_PORT` | `4000` | Express API port |
| `WEB_ORIGIN` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `GEMINI_API_KEY` | *(empty)* | Server-side Gemini API key (never prefixed with `VITE_`) |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Configured Gemini model name |
| `AI_MOCK_MODE` | `true` | Uses deterministic local analyser when `true` or when `GEMINI_API_KEY` is unset |

## Running in Development

```bash
npm run dev
```

- Web app: `http://localhost:5173`
- API health check: `http://localhost:4000/api/health`

## Verification Commands

```bash
npm run typecheck   # Type-check shared, api, and web
npm test            # Run Vitest unit and integration tests
npm run build       # Build all workspaces for production
```

## API Endpoints

- `GET /api/health` — Service status and active mode (`live` or `mock`)
- `POST /api/analysis` — Analyse a pasted client request and return validated analysis
- `POST /api/analysis/:id/questions` — Regenerate clarification questions from current project state
- `POST /api/analysis/:id/tradeoffs` — Refresh suggested trade-off options for unresolved decisions
- `POST /api/analysis/:id/brief` — Regenerate the project brief from confirmed + approved state
- `POST /api/analysis/:id/handoff` — Generate an optional developer handoff with Proposed recommendations

## Privacy & Responsible Design

- When running in `live` mode, the pasted request is sent server-side to the configured Gemini provider. In `mock` mode, analysis stays local.
- The API is stateless and does not persist raw client requests or log request bodies/secrets.
- Pasted client text is treated strictly as untrusted data, wrapped in `<client_request>` delimiters to mitigate prompt injection.
- Evidence quotes for Confirmed/Unclear items are verified deterministically in application code.
- Users remain responsible for reviewing and approving extracted requirements and briefs.

## Demo Walkthrough

1. Open `http://localhost:5173` and click any example scenario (try **Partial request**, **Contradictory**, or **Prompt injection test**).
2. Click **Analyse request**.
3. Review **Overview**, then open **Requirements** and hover any card to highlight its exact quote in the read-only Original Request panel.
4. Open **Graph** to inspect the interactive React Flow knowledge graph (and toggle **List view** for the accessible alternative).
5. Open **Questions & Trade-offs**, select a suggested option or enter a custom answer, and click **Approve decision**.
6. Switch back to **Graph** to see the decision and question nodes updated to Approved/Answered.
7. Open **Brief**, click **Sync brief from current state**, edit inline, and export via Copy, Markdown, JSON, or Print / PDF.
8. Open **Developer Handoff** to generate the optional proposed technical package and copyable coding-agent prompt.
9. Refresh the browser to confirm local persistence restores your project.
