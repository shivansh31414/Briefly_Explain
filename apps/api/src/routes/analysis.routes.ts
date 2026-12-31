import { Router } from "express";
import {
  AnalyzeRequestBodySchema,
  FollowUpProjectBodySchema,
} from "@briefready/shared";
import { validateBody } from "../middleware/validate-request.js";
import {
  runAnalysisPipeline,
  runBriefPipeline,
  runHandoffPipeline,
  runQuestionsPipeline,
  runTradeoffsPipeline,
} from "../ai/pipeline/index.js";
import { buildKnowledgeGraph } from "../ai/pipeline/build-graph.js";

export const analysisRouter = Router();

analysisRouter.post(
  "/",
  validateBody(AnalyzeRequestBodySchema),
  async (req, res, next) => {
    try {
      const { originalRequest } = req.body as { originalRequest: string };
      const analysis = await runAnalysisPipeline(originalRequest);
      res.status(200).json({
        success: true,
        data: analysis,
        meta: {
          requestId: req.requestId,
          mode: analysis.mode,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

analysisRouter.post(
  "/:id/questions",
  validateBody(FollowUpProjectBodySchema),
  async (req, res, next) => {
    try {
      const { project } = req.body;
      const questions = await runQuestionsPipeline(project);
      const graph = buildKnowledgeGraph(project.requirements, project.decisions, questions);
      res.json({
        success: true,
        data: { questions, graph },
        meta: { requestId: req.requestId, mode: project.mode },
      });
    } catch (err) {
      next(err);
    }
  }
);

analysisRouter.post(
  "/:id/tradeoffs",
  validateBody(FollowUpProjectBodySchema),
  async (req, res, next) => {
    try {
      const { project, decisionIds } = req.body;
      const decisions = await runTradeoffsPipeline(project, decisionIds);
      const graph = buildKnowledgeGraph(project.requirements, decisions, project.questions);
      res.json({
        success: true,
        data: { decisions, graph },
        meta: { requestId: req.requestId, mode: project.mode },
      });
    } catch (err) {
      next(err);
    }
  }
);

analysisRouter.post(
  "/:id/brief",
  validateBody(FollowUpProjectBodySchema),
  async (req, res, next) => {
    try {
      const { project } = req.body;
      const brief = await runBriefPipeline(project);
      res.json({
        success: true,
        data: { brief },
        meta: { requestId: req.requestId, mode: project.mode },
      });
    } catch (err) {
      next(err);
    }
  }
);

analysisRouter.post(
  "/:id/handoff",
  validateBody(FollowUpProjectBodySchema),
  async (req, res, next) => {
    try {
      const { project } = req.body;
      const handoff = await runHandoffPipeline(project);
      res.json({
        success: true,
        data: { handoff },
        meta: { requestId: req.requestId, mode: project.mode },
      });
    } catch (err) {
      next(err);
    }
  }
);
