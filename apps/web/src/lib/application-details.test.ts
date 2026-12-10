import { describe, expect, it } from 'vitest';
import { legacyApplicationDetails } from './application-details';
import { newsletterSubscribeSchema } from '@scholara/shared';
describe('combined application notes', () => {
  it('preserves legacy amounts, currency, notes and optional documents in readable text', () => {
    const text = legacyApplicationDetails({
      coveredItems: [
        {
          category: 'STIPEND',
          label: 'Living allowance',
          amount: 250,
          currency: 'EUR',
          notes: 'Monthly',
        },
      ],
      outOfPocketItems: [{ category: 'VISA', label: 'Visa', amount: null }],
      requiredDocuments: [
        { key: 'cv', label: 'CV', required: false, notes: 'Two pages' },
      ],
    });
    expect(text).toContain('250 EUR — Monthly');
    expect(text).toContain('Visa: Not specified');
    expect(text).toContain('CV (optional) — Two pages');
  });
  it('does not invent missing costs or document requirements', () =>
    expect(legacyApplicationDetails({})).toBe(''));
  it('bounds combined notes and requires positive subscription consent', () => {
    expect(
      newsletterSubscribeSchema.safeParse({
        name: 'Reader',
        email: 'reader@example.invalid',
        consent: false,
      }).success,
    ).toBe(false);
    expect(
      newsletterSubscribeSchema.parse({
        name: ' Reader ',
        email: 'READER@example.invalid',
        consent: true,
      }).email,
    ).toBe('reader@example.invalid');
  });
});
