import argon2 from 'argon2';
import { staffRepository as repo } from '../repositories/staff';
import { AppError } from '../errors';
import type { StaffActor } from '@scholara/shared';
export const staffService = {
  list: repo.list,
  async create(input: {
    name: string;
    email: string;
    temporaryPassword: string;
  }) {
    return repo.create({
      name: input.name,
      email: input.email,
      passwordHash: await argon2.hash(input.temporaryPassword, {
        type: argon2.argon2id,
      }),
    });
  },
  async status(
    actor: StaffActor,
    id: string,
    status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED',
  ) {
    const target = await repo.byId(id);
    if (
      !target ||
      target.role !== 'EDITOR' ||
      id === actor.id ||
      target.status === 'REVOKED'
    )
      throw new AppError(
        403,
        'Only non-revoked Editor accounts can be managed here',
      );
    return repo.status(id, status);
  },
  async reset(actor: StaffActor, id: string, password: string) {
    const target = await repo.byId(id);
    if (
      !target ||
      target.role !== 'EDITOR' ||
      id === actor.id ||
      target.status === 'REVOKED'
    )
      throw new AppError(403, 'This account cannot be reset here');
    return repo.reset(
      id,
      await argon2.hash(password, { type: argon2.argon2id }),
    );
  },
  async changePassword(actor: StaffActor, current: string, password: string) {
    const user = await repo.byId(actor.id);
    if (
      !user ||
      user.status !== 'ACTIVE' ||
      !(await argon2.verify(user.passwordHash, current))
    )
      throw new AppError(400, 'Current password is incorrect');
    await repo.changePassword(
      actor.id,
      user.passwordHash,
      await argon2.hash(password, { type: argon2.argon2id }),
    );
  },
};
