import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmailProvider, resolveEmailMode } from './email';
import { logger } from '../logger';
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe('email provider selection', () => {
  const settings = {
    NODE_ENV: 'development' as const,
    EMAIL_DELIVERY: 'auto' as const,
  };
  it('defaults to local dry-run, switches to Resend with both settings, and disables incomplete production configuration', () => {
    expect(resolveEmailMode(settings)).toBe('dry-run');
    expect(
      resolveEmailMode({
        ...settings,
        RESEND_API_KEY: 'test-only',
        EMAIL_FROM: 'sender@example.invalid',
      }),
    ).toBe('resend');
    expect(resolveEmailMode({ ...settings, NODE_ENV: 'production' })).toBe(
      'off',
    );
    expect(
      resolveEmailMode({
        ...settings,
        EMAIL_DELIVERY: 'dry-run',
        NODE_ENV: 'production',
      }),
    ).toBe('dry-run');
  });
  it('prints local previews without contacting any provider', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const log = vi.spyOn(logger, 'info').mockImplementation(() => undefined);
    await createEmailProvider('dry-run').send({
      to: 'preview@example.invalid',
      subject: 'Preview',
      html: '<p>Preview</p>',
      idempotencyKey: 'test-only',
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(
      expect.objectContaining({
        emailPreview: expect.objectContaining({
          to: 'preview@example.invalid',
        }),
      }),
      expect.stringContaining('DRY RUN'),
    );
  });
  it('sends the idempotency key and unsubscribe header to Resend without logging the message', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ id: 'email-id' }), { status: 200 }),
      );
    vi.stubGlobal('fetch', fetch);
    const log = vi.spyOn(logger, 'info');
    await createEmailProvider('resend').send({
      to: 'reader@example.invalid',
      subject: 'New scholarship',
      html: '<p>Test only</p>',
      idempotencyKey: 'publication:test:reader',
      unsubscribeUrl: 'https://example.invalid/unsubscribe',
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://api.resend.com/emails',
      expect.objectContaining({
        headers: expect.objectContaining({
          'Idempotency-Key': 'publication:test:reader',
        }),
      }),
    );
    const body = JSON.parse(fetch.mock.calls[0][1].body as string) as {
      headers: Record<string, string>;
    };
    expect(body.headers['List-Unsubscribe']).toBe(
      '<https://example.invalid/unsubscribe>',
    );
    expect(log).not.toHaveBeenCalled();
  });
});
