import { it, expect, vi, afterEach } from 'vitest';
import { readConsent, saveConsent, CONSENT_KEY } from './consent';
afterEach(() => vi.unstubAllGlobals());
it('defaults to no consent and persists only the selected analytics preference', () => {
  const values = new Map<string, string>();
  const dispatchEvent = vi.fn();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => values.set(k, v),
  });
  vi.stubGlobal('window', { dispatchEvent });
  expect(readConsent()).toBeNull();
  saveConsent(false);
  expect(readConsent()?.analytics).toBe(false);
  expect(JSON.parse(values.get(CONSENT_KEY)!).version).toBe(1);
  saveConsent(true);
  expect(readConsent()?.analytics).toBe(true);
  expect(dispatchEvent).toHaveBeenCalledTimes(2);
});
it('treats malformed, future-version or unavailable storage as no consent', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => JSON.stringify({ version: 2, analytics: true }),
  });
  expect(readConsent()).toBeNull();
  vi.stubGlobal('localStorage', {
    getItem: () => {
      throw new Error('blocked');
    },
  });
  expect(readConsent()).toBeNull();
});
