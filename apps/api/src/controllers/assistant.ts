import type { RequestHandler } from 'express';
import { assistantRequestSchema } from '@scholara/shared';
import { askAssistant } from '../services/assistant';
export const assistant: RequestHandler = async (req, res) => {
  res.json(await askAssistant(assistantRequestSchema.parse(req.body)));
};
