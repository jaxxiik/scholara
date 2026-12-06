export const CONSENT_KEY = 'scholara-consent-v1';
export type Consent = { version: 1; analytics: boolean; updatedAt: string };
export function readConsent(): Consent | null {
  try {
    const raw: unknown = JSON.parse(
      localStorage.getItem(CONSENT_KEY) ?? 'null',
    );
    if (
      raw &&
      typeof raw === 'object' &&
      'version' in raw &&
      raw.version === 1 &&
      'analytics' in raw &&
      typeof raw.analytics === 'boolean' &&
      'updatedAt' in raw &&
      typeof raw.updatedAt === 'string'
    )
      return raw as Consent;
  } catch {
    /* Storage may be unavailable. */
  }
  return null;
}
export function saveConsent(analytics: boolean) {
  const choice: Consent = {
    version: 1,
    analytics,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(choice));
  } catch {
    /* Choice still applies for this page. */
  }
  window.dispatchEvent(new CustomEvent('scholara:consent', { detail: choice }));
  return choice;
}
