import { aiDraftService } from '../services/ai-drafts';
import { aiApprovalSchema } from '@scholara/shared';
import type { RequestHandler } from 'express';
import { z, idSchema, moderationActionSchema, safeUrl } from '@scholara/shared';
import { recommendationService as service } from '../services/recommendations';
import { runJob } from '../services/jobs';
export const pending: RequestHandler = async (_req, res) => {
  res.json(await service.pending());
};
export const detail: RequestHandler = async (req, res) => {
  res.json(await service.detail(idSchema.parse(req.params.id)));
};
export const moderate: RequestHandler = async (req, res) => {
  res.json(
    await service.moderate(
      idSchema.parse(req.params.id),
      moderationActionSchema.parse(req.params.action) === 'approve',
    ),
  );
};
export const banner: RequestHandler = async (req, res) => {
  const input = z.object({ bannerImageUrl: safeUrl }).strict().parse(req.body);
  res.json(
    await service.banner(idSchema.parse(req.params.id), input.bannerImageUrl),
  );
};
export const status: RequestHandler = async (_req, res) => {
  res.json(await service.status());
};
export const run: RequestHandler = async (_req, res) => {
  res.json(await runJob('ingest'));
};

export const drafts: RequestHandler = async (_req, res) => {
  res.json(await aiDraftService.pending());
};
export const draft: RequestHandler = async (req, res) => {
  res.json(await aiDraftService.detail(idSchema.parse(req.params.id)));
};
export const approveDraft: RequestHandler = async (req, res) => {
  const input = aiApprovalSchema.parse(req.body);
  res.json(
    await aiDraftService.approve(
      idSchema.parse(req.params.id),
      input.scholarship,
      res.locals.admin,
    ),
  );
};
export const rejectDraft: RequestHandler = async (req, res) => {
  res.json(await aiDraftService.reject(idSchema.parse(req.params.id)));
};
