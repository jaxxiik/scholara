import { afterEach, expect, it, vi } from 'vitest';
import { handleLogin } from './login-handler';
const original = { ...process.env };
afterEach(() => {
  process.env = { ...original };
});
const request = (
  body: Record<string, string> = {
    email: 'synthetic@example.invalid',
    password: 'synthetic-password',
  },
  origin = 'http://localhost:3000',
) =>
  new Request('http://localhost:3000/auth/login?portal=admin', {
    method: 'POST',
    headers: {
      Origin: origin,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(body),
  });
it('forwards credentials only in POST JSON and surfaces wrong credentials without URL leaks', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      Response.json({ error: { message: 'invalid' } }, { status: 401 }),
    );
  const r = await handleLogin(request(), send);
  expect(r.status).toBe(303);
  expect(r.headers.get('location')).toBe(
    'http://localhost:3000/admin/login?error=invalid',
  );
  expect(r.headers.get('location')).not.toContain('password');
  expect(send.mock.calls[0][1]?.method).toBe('POST');
  expect(JSON.parse(String(send.mock.calls[0][1]?.body))).toEqual({
    email: 'synthetic@example.invalid',
    password: 'synthetic-password',
  });
});
it('rejects untrusted origins and invalid form data before calling the API', async () => {
  const send = vi.fn<typeof fetch>();
  expect(
    (
      await handleLogin(request(undefined, 'https://evil.invalid'), send)
    ).headers.get('location'),
  ).toContain('error=origin');
  expect(
    (
      await handleLogin(request({ email: 'bad', password: '' }), send)
    ).headers.get('location'),
  ).toContain('error=invalid');
  expect(send).not.toHaveBeenCalled();
});
it('sets only the Admin session cookie and routes first-login Editors to password replacement', async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json(
      { admin: { role: 'EDITOR', mustChangePassword: true } },
      {
        headers: {
          'Set-Cookie':
            'scholara_admin=synthetic; Path=/; HttpOnly; SameSite=Lax',
        },
      },
    ),
  );
  const r = await handleLogin(request(), send);
  expect(r.headers.get('location')).toBe(
    'http://localhost:3000/admin/password',
  );
  expect(r.headers.get('set-cookie')).toContain('HttpOnly');
  expect(r.headers.get('cache-control')).toBe('no-store');
});
it('reports rate-limit and connection failures clearly', async () => {
  expect(
    (
      await handleLogin(
        request(),
        vi
          .fn<typeof fetch>()
          .mockResolvedValue(new Response('', { status: 429 })),
      )
    ).headers.get('location'),
  ).toContain('error=limited');
  expect(
    (
      await handleLogin(
        request(),
        vi.fn<typeof fetch>().mockRejectedValue(new Error('network')),
      )
    ).headers.get('location'),
  ).toContain('error=unavailable');
});
it('accepts only explicitly configured extra LAN origins in development', async () => {
  process.env = { ...process.env, NODE_ENV: 'development' };
  process.env.DEV_ALLOWED_ORIGINS = 'http://172.20.10.2:3000';
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response('', { status: 401 }));
  expect(
    (
      await handleLogin(request(undefined, 'http://172.20.10.2:3000'), send)
    ).headers.get('location'),
  ).toContain('error=invalid');
  process.env = { ...process.env, NODE_ENV: 'production' };
  expect(
    (
      await handleLogin(request(undefined, 'http://172.20.10.2:3000'), send)
    ).headers.get('location'),
  ).toContain('error=origin');
  expect(send).toHaveBeenCalledTimes(1);
});

it('preserves the trusted browser origin behind a different internal server hostname', async () => {
  process.env = {
    ...process.env,
    NODE_ENV: 'development',
    DEV_ALLOWED_ORIGINS: 'http://172.20.10.2:3000',
  };
  const send = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json(
      { admin: { role: 'ADMIN', mustChangePassword: false } },
      {
        headers: {
          'Set-Cookie':
            'scholara_admin=synthetic; Path=/; HttpOnly; SameSite=Lax',
        },
      },
    ),
  );
  const r = await handleLogin(
    request(undefined, 'http://172.20.10.2:3000'),
    send,
  );
  expect(r.headers.get('location')).toBe('http://172.20.10.2:3000/admin');
});
