import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../repositories/newsletter', () => ({
  newsletterRepository: {
    pending: vi.fn(),
    current: vi.fn(),
    done: vi.fn(),
    failed: vi.fn(),
    request: vi.fn(),
    confirm: vi.fn(),
    unsubscribe: vi.fn(),
  },
}));
vi.mock('./job-lock', () => ({
  withJobLock: vi.fn((_name: string, fn: () => Promise<unknown>) => fn()),
}));
vi.mock('../providers/email', () => ({
  emailProvider: {
    mode: 'dry-run',
    send: vi.fn().mockResolvedValue({ id: 'test' }),
  },
}));
import { newsletterRepository as repo } from '../repositories/newsletter';
import { emailProvider } from '../providers/email';
import { dispatchNewsletter, escapeEmail } from './newsletter';
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repo.pending).mockResolvedValue([]);
});
describe('notification outbox safeguards', () => {
  it('does no work when delivery is disabled', async () => {
    await dispatchNewsletter({ mode: 'off', send: vi.fn() });
    expect(repo.pending).not.toHaveBeenCalled();
  });
  it('skips retries beyond provider idempotency window and inactive recipients', async () => {
    const row = {
      id: 'test',
      key: 'publication:test',
      kind: 'PUBLICATION',
      createdAt: new Date(Date.now() - 24 * 3600000),
      attempts: 1,
      subscriber: {
        status: 'ACTIVE',
        confirmedAt: new Date(),
        email: 'fixture@example.invalid',
        name: 'Fixture',
        unsubscribeToken: 'a'.repeat(64),
      },
      scholarship: {
        status: 'PUBLISHED',
        isSample: false,
        deadline: null,
        isRolling: false,
      },
    };
    vi.mocked(repo.pending).mockResolvedValue([row] as never);
    vi.mocked(repo.current).mockResolvedValue(row as never);
    await dispatchNewsletter();
    expect(emailProvider.send).not.toHaveBeenCalled();
    expect(repo.done).toHaveBeenCalledWith('test', 'SKIPPED');
  });
  it('escapes user supplied HTML in emails', () =>
    expect(escapeEmail('<img src="x"> & \'')).toBe(
      '&lt;img src=&quot;x&quot;&gt; &amp; &#39;',
    ));
});
