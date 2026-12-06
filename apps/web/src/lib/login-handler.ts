import { NextResponse } from 'next/server';
import { loginSchema, z } from '@scholara/shared';
import { apiUrl } from './api';
const session = z.object({
  admin: z.object({
    role: z.enum(['ADMIN', 'EDITOR']),
    mustChangePassword: z.boolean(),
  }),
});
export async function handleLogin(req: Request, send: typeof fetch = fetch) {
  const url = new URL(req.url);
  const path =
    url.searchParams.get('portal') === 'staff'
      ? '/staff/login'
      : '/admin/login';
  const origins = [
    process.env.WEB_URL ?? 'http://localhost:3000',
    ...(process.env.NODE_ENV === 'development'
      ? (process.env.DEV_ALLOWED_ORIGINS ?? '').split(',').filter(Boolean)
      : []),
  ].map((v) => new URL(v.trim()).origin);
  const origin = req.headers.get('origin');
  const redirectOrigin =
    origin && origins.includes(origin) ? origin : origins[0];
  const fail = (error: string) => {
    const response = NextResponse.redirect(
      new URL(path + '?error=' + error, redirectOrigin),
      303,
    );
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
  };
  if (!origin || !origins.includes(origin)) return fail('origin');
  if (
    !req.headers
      .get('content-type')
      ?.startsWith('application/x-www-form-urlencoded') ||
    Number(req.headers.get('content-length') ?? 0) > 4096
  )
    return fail('invalid');
  try {
    const input = loginSchema.safeParse(
      Object.fromEntries(await req.formData()),
    );
    if (!input.success) return fail('invalid');
    const result = await send(apiUrl() + '/api/v1/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify(input.data),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    if (!result.ok)
      return fail(
        result.status === 401 || result.status === 400
          ? 'invalid'
          : result.status === 429
            ? 'limited'
            : result.status === 403
              ? 'origin'
              : 'unavailable',
      );
    const data = session.parse(await result.json());
    const destination = data.admin.mustChangePassword
      ? '/admin/password'
      : data.admin.role === 'EDITOR'
        ? '/admin/scholarships'
        : '/admin';
    const response = NextResponse.redirect(
      new URL(destination, redirectOrigin),
      303,
    );
    const cookies = result.headers.getSetCookie();
    if (!cookies.some((v) => v.startsWith('scholara_admin=')))
      return fail('unavailable');
    for (const cookie of cookies)
      if (cookie.startsWith('scholara_admin='))
        response.headers.append('Set-Cookie', cookie);
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
  } catch {
    return fail('unavailable');
  }
}
