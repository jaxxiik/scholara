import type { RequestHandler } from 'express';
import {
  faqInputSchema,
  inquiryInputSchema,
  inquiryStatusSchema,
  idSchema,
} from '@scholara/shared';
import { contentService as service } from '../services/content';
export const publicFaqs: RequestHandler = async (_req, res) => {
  res.json(await service.faqs());
};
export const faqs: RequestHandler = async (_req, res) => {
  res.json(await service.faqs(true));
};
export const createFaq: RequestHandler = async (req, res) => {
  res.status(201).json(await service.faq(faqInputSchema.parse(req.body)));
};
export const updateFaq: RequestHandler = async (req, res) => {
  res.json(
    await service.faq(
      faqInputSchema.parse(req.body),
      idSchema.parse(req.params.id),
    ),
  );
};
export const deleteFaq: RequestHandler = async (req, res) => {
  await service.deleteFaq(idSchema.parse(req.params.id));
  res.status(204).end();
};
export const inquiry: RequestHandler = async (req, res) => {
  await service.inquiry(inquiryInputSchema.parse(req.body));
  res.status(201).json({ received: true });
};
export const inquiries: RequestHandler = async (_req, res) => {
  res.json(await service.inquiries());
};
export const resolve: RequestHandler = async (req, res) => {
  res.json(
    await service.resolve(
      idSchema.parse(req.params.id),
      inquiryStatusSchema.parse(req.body).resolved,
    ),
  );
};
