import crypto from "node:crypto";
import { z } from "zod";
import {
  ClarificationQuestionSchema,
  DecisionOptionSchema,
  DecisionSchema,
  DeveloperHandoffSchema,
  ProjectBriefSchema,
  RequirementSchema,
  type ClarificationQuestion,
  type Decision,
  type DeveloperHandoff,
  type ProjectAnalysis,
  type ProjectBrief,
  type Requirement,
} from "@briefready/shared";
import { env, isMockMode } from "../../config/env.js";
import { generateValidatedJson } from "../model-client.js";
import { runMockAnalysis } from "../mock-provider.js";
import { buildExtractRequirementsPrompt } from "../prompts/extract-requirements.prompt.js";
import { buildDetectGapsPrompt } from "../prompts/detect-gaps.prompt.js";
import { buildQuestionsPrompt } from "../prompts/questions.prompt.js";
import { buildTradeoffsPrompt } from "../prompts/tradeoffs.prompt.js";
import { buildBriefPrompt, buildHandoffPrompt } from "../prompts/brief-and-handoff.prompt.js";
import { validateEvidence } from "../validation/evidence-validator.js";
import { buildKnowledgeGraph } from "./build-graph.js";
import { generateBriefDeterministic } from "./generate-brief.js";
import { generateHandoffDeterministic } from "./generate-handoff.js";

const ExtractResponseSchema = z.object({
  requirements: z.array(RequirementSchema),
});

const DecisionsResponseSchema = z.object({
  decisions: z.array(DecisionSchema),
});

const QuestionsResponseSchema = z.object({
  questions: z.array(ClarificationQuestionSchema),
});

const TradeoffsResponseSchema = z.object({
  decisions: z.array(
    z.object({
      id: z.string().min(1),
      options: z.array(DecisionOptionSchema),
    })
  ),
});

export interface PipelineDeps {
  useMock?: boolean;
  generateRaw?: (prompt: string) => Promise<string>;
}

export async function runAnalysisPipeline(
  originalRequest: string,
  deps?: PipelineDeps
): Promise<ProjectAnalysis> {
  const useMock = deps?.useMock ?? (isMockMode(env) && !deps?.generateRaw);
  const now = new Date().toISOString();
  const projectId = crypto.randomUUID();

  let rawRequirements: Requirement[];
  let decisions: Decision[];
  let questions: ClarificationQuestion[];
  let warnings: string[] = [];

  if (useMock) {
    const mock = runMockAnalysis(originalRequest);
    rawRequirements = mock.requirements;
    decisions = mock.decisions;
    questions = mock.questions;
    warnings = mock.warnings;
  } else {
    const extracted = await generateValidatedJson({
      prompt: buildExtractRequirementsPrompt(originalRequest),
      schema: ExtractResponseSchema,
      generateRaw: deps?.generateRaw,
    });
    rawRequirements = extracted.requirements;

    const evidenceCheckFirst = validateEvidence(rawRequirements, originalRequest);
    rawRequirements = evidenceCheckFirst.requirements;
    warnings.push(...evidenceCheckFirst.warnings);

    const gaps = await generateValidatedJson({
      prompt: buildDetectGapsPrompt(rawRequirements, originalRequest),
      schema: DecisionsResponseSchema,
      generateRaw: deps?.generateRaw,
    });
    decisions = gaps.decisions;

    const qResult = await generateValidatedJson({
      prompt: buildQuestionsPrompt(decisions, rawRequirements),
      schema: QuestionsResponseSchema,
      generateRaw: deps?.generateRaw,
    });
    questions = qResult.questions;
  }

  // Always run deterministic evidence verification even for mock output
  const evidenceChecked = validateEvidence(rawRequirements, originalRequest);
  const finalRequirements = evidenceChecked.requirements;
  for (const w of evidenceChecked.warnings) {
    if (!warnings.includes(w)) warnings.push(w);
  }

  const graph = buildKnowledgeGraph(finalRequirements, decisions, questions);

  const analysis: ProjectAnalysis = {
    id: projectId,
    originalRequest,
    createdAt: now,
    updatedAt: now,
    mode: useMock ? "mock" : "live",
    warnings,
    requirements: finalRequirements,
    decisions,
    questions,
    graph,
  };

  analysis.brief = generateBriefDeterministic(analysis);
  return analysis;
}

export async function runQuestionsPipeline(
  project: ProjectAnalysis,
  deps?: PipelineDeps
): Promise<ClarificationQuestion[]> {
  const useMock = deps?.useMock ?? (isMockMode(env) && !deps?.generateRaw);
  if (useMock) {
    const unresolved = project.decisions.filter((d) => d.status === "unresolved");
    const existingByDecision = new Map(project.questions.map((q) => [q.decisionId, q]));
    return unresolved.map((d, idx) => {
      const existing = existingByDecision.get(d.id);
      if (existing) return existing;
      return {
        id: `q-regen-${idx + 1}`,
        decisionId: d.id,
        question: `Could you clarify "${d.title}"?`,
        reason: d.reason,
        priority: d.priority,
        status: "open" as const,
      };
    });
  }

  const res = await generateValidatedJson({
    prompt: buildQuestionsPrompt(project.decisions, project.requirements),
    schema: QuestionsResponseSchema,
    generateRaw: deps?.generateRaw,
  });
  return res.questions;
}

export async function runTradeoffsPipeline(
  project: ProjectAnalysis,
  decisionIds?: string[],
  deps?: PipelineDeps
): Promise<Decision[]> {
  const targetDecisions = decisionIds?.length
    ? project.decisions.filter((d) => decisionIds.includes(d.id))
    : project.decisions.filter((d) => d.status === "unresolved");

  const useMock = deps?.useMock ?? (isMockMode(env) && !deps?.generateRaw);
  if (useMock) {
    return project.decisions.map((d) => {
      if (!targetDecisions.some((t) => t.id === d.id) || d.options.length > 0) {
        return d;
      }
      return {
        ...d,
        options: [
          {
            id: `${d.id}-opt-simple`,
            label: "Minimal baseline approach",
            explanation: `Keep "${d.title}" to the smallest practical scope for initial launch.`,
            benefits: ["Lower implementation risk", "Faster alignment"],
            tradeoffs: ["May need follow-up enhancements later"],
            impactSummary: "Smallest relative scope and complexity.",
            isSuggested: true as const,
          },
          {
            id: `${d.id}-opt-full`,
            label: "Expanded flexible approach",
            explanation: `Design "${d.title}" to accommodate future expansion from day one.`,
            benefits: ["Less rework if scope grows"],
            tradeoffs: ["Adds upfront decisions and build effort"],
            impactSummary: "Moderate increase in upfront scope and maintenance.",
            isSuggested: true as const,
          },
        ],
      };
    });
  }

  const res = await generateValidatedJson({
    prompt: buildTradeoffsPrompt(targetDecisions, project.requirements),
    schema: TradeoffsResponseSchema,
    generateRaw: deps?.generateRaw,
  });

  const optionsById = new Map(res.decisions.map((d) => [d.id, d.options]));
  return project.decisions.map((d) => {
    const newOptions = optionsById.get(d.id);
    return newOptions ? { ...d, options: newOptions } : d;
  });
}

export async function runBriefPipeline(
  project: ProjectAnalysis,
  deps?: PipelineDeps
): Promise<ProjectBrief> {
  // Always produce deterministic grounded brief first so unapproved options can never leak in
  const deterministicBrief = generateBriefDeterministic(project);
  const useMock = deps?.useMock ?? (isMockMode(env) && !deps?.generateRaw);
  if (useMock) {
    return deterministicBrief;
  }

  try {
    return await generateValidatedJson({
      prompt: buildBriefPrompt(project),
      schema: ProjectBriefSchema,
      generateRaw: deps?.generateRaw,
    });
  } catch {
    return deterministicBrief;
  }
}

export async function runHandoffPipeline(
  project: ProjectAnalysis,
  deps?: PipelineDeps
): Promise<DeveloperHandoff> {
  const deterministicHandoff = generateHandoffDeterministic(project);
  const useMock = deps?.useMock ?? (isMockMode(env) && !deps?.generateRaw);
  if (useMock) {
    return deterministicHandoff;
  }

  try {
    return await generateValidatedJson({
      prompt: buildHandoffPrompt(project),
      schema: DeveloperHandoffSchema,
      generateRaw: deps?.generateRaw,
    });
  } catch {
    return deterministicHandoff;
  }
}
