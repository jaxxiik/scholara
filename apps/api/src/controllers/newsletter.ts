import type { RequestHandler } from 'express';
import {
  newsletterSubscribeSchema,
  newsletterTokenSchema,
} from '@scholara/shared';
import * as service from '../services/newsletter';
export const subscribe: RequestHandler = async (req, res) => {
  res
    .status(202)
    .json(await service.subscribe(newsletterSubscribeSchema.parse(req.body)));
};
export const confirm: RequestHandler = async (req, res) => {
  res.json(
    await service.confirmSubscription(
      newsletterTokenSchema.parse(req.body).token,
    ),
  );
};
export const unsubscribe: RequestHandler = async (req, res) => {
  res.json(
    await service.unsubscribe(newsletterTokenSchema.parse(req.body).token),
  );
};
