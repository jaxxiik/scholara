import type { RequestHandler } from 'express';
import {
  staffCreateSchema,
  staffStatusSchema,
  staffPasswordSchema,
  passwordChangeSchema,
  idSchema,
} from '@scholara/shared';
import { staffService as service } from '../services/staff';
import { ADMIN_COOKIE, cookieOptions } from '../services/auth';
export const list: RequestHandler = async (_req, res) => {
  res.json(await service.list());
};
export const create: RequestHandler = async (req, res) => {
  res.status(201).json(await service.create(staffCreateSchema.parse(req.body)));
};
export const status: RequestHandler = async (req, res) => {
  res.json(
    await service.status(
      res.locals.admin,
      idSchema.parse(req.params.id),
      staffStatusSchema.parse(req.body).status,
    ),
  );
};
export const reset: RequestHandler = async (req, res) => {
  res.json(
    await service.reset(
      res.locals.admin,
      idSchema.parse(req.params.id),
      staffPasswordSchema.parse(req.body).temporaryPassword,
    ),
  );
};
export const password: RequestHandler = async (req, res) => {
  const input = passwordChangeSchema.parse(req.body);
  await service.changePassword(
    res.locals.admin,
    input.currentPassword,
    input.newPassword,
  );
  res.clearCookie(ADMIN_COOKIE, cookieOptions).status(204).end();
};
