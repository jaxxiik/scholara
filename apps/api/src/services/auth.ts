import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { adminRepository } from '../repositories/admin';
import { AppError } from '../errors';
export const ADMIN_COOKIE = 'scholara_admin';
export const cookieOptions = {
  httpOnly: true,
  secure: config.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};
export function signAdmin(id: string, version = 0) {
  return jwt.sign({ kind: 'admin', version }, config.ADMIN_JWT_SECRET, {
    subject: id,
    issuer: 'scholara-api',
    audience: 'scholara-admin',
    expiresIn: '30m',
  });
}
export function verifyAdminSession(token: string) {
  const p = jwt.verify(token, config.ADMIN_JWT_SECRET, {
    algorithms: ['HS256'],
    issuer: 'scholara-api',
    audience: 'scholara-admin',
  });
  if (
    typeof p === 'string' ||
    p.kind !== 'admin' ||
    !p.sub ||
    !Number.isInteger(p.version)
  )
    throw new AppError(401, 'Invalid session');
  return { id: p.sub, version: p.version as number };
}
export function verifyAdmin(token: string) {
  return verifyAdminSession(token).id;
}
let dummyHash: Promise<string> | undefined;
export async function login(email: string, password: string) {
  const admin = await adminRepository.byEmail(email);
  dummyHash ??= argon2.hash('unusable-dummy-password', {
    type: argon2.argon2id,
  });
  const valid = await argon2.verify(
    admin?.passwordHash ?? (await dummyHash),
    password,
  );
  if (!admin || !valid || admin.status !== 'ACTIVE')
    throw new AppError(401, 'Invalid email or password');
  await adminRepository.login(admin.id);
  return {
    token: signAdmin(admin.id, admin.sessionVersion),
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      mustChangePassword: admin.mustChangePassword,
    },
  };
}
