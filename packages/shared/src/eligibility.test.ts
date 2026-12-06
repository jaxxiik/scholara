import { describe, it, expect } from 'vitest';
import {
  scholarshipInputSchema,
  normalizeEligibility,
  inferEligibilityScope,
  isWorldwide,
} from './index';
const base = {
  title: 'Preview Graduate Award',
  slug: 'preview-graduate-award',
  providerName: 'Preview Institute',
  providerType: 'UNIVERSITY',
  hostCountry: 'DE',
  hostRegion: 'EUROPE',
  degreeLevels: ['MASTER'],
  fundingType: 'FULL',
  summary: 'A fictional award used only for validation.',
  description: 'Fictional scholarship data for validation testing only.',
  englishRequirement: 'NOT_SPECIFIED',
  officialUrl: 'https://example.com/preview',
  isSample: true,
};
describe('eligibility scope contract', () => {
  it('normalizes worldwide scope and does not restrict it to stale country selections', () => {
    const s = scholarshipInputSchema.parse({
      ...base,
      eligibilityScope: 'WORLDWIDE',
      eligibleCountries: ['NG'],
    });
    expect(s.eligibleRegions).toEqual(['GLOBAL']);
    expect(s.eligibleCountries).toEqual([]);
    expect(s.openToAfricanStudents).toBe(true);
    expect(isWorldwide(s)).toBe(true);
  });
  it('rejects exclusions under a worldwide claim', () => {
    expect(
      scholarshipInputSchema.safeParse({
        ...base,
        eligibilityScope: 'WORLDWIDE',
        excludedCountries: ['NG'],
      }).success,
    ).toBe(false);
  });
  it('requires continents or countries for the respective scope', () => {
    expect(
      scholarshipInputSchema.safeParse({
        ...base,
        eligibilityScope: 'CONTINENTS',
      }).success,
    ).toBe(false);
    expect(
      scholarshipInputSchema.safeParse({
        ...base,
        eligibilityScope: 'COUNTRIES',
      }).success,
    ).toBe(false);
  });
  it('normalizes continent scope and derives African availability', () => {
    const s = scholarshipInputSchema.parse({
      ...base,
      eligibilityScope: 'CONTINENTS',
      eligibleRegions: ['AFRICA', 'ASIA'],
      eligibleCountries: ['CA'],
    });
    expect(s.eligibleCountries).toEqual([]);
    expect(s.openToAfricanStudents).toBe(true);
  });
  it('preserves mixed or globally restricted legacy eligibility without a worldwide badge', () => {
    const old = {
      eligibleRegions: ['GLOBAL'] as 'GLOBAL'[],
      eligibleCountries: [],
      excludedCountries: ['NG'],
      openToAfricanStudents: false,
    };
    expect(inferEligibilityScope(old)).toBe('UNSPECIFIED');
    expect(normalizeEligibility(old).eligibleRegions).toEqual(['GLOBAL']);
    expect(isWorldwide(old)).toBe(false);
  });
  it('does not carry an African flag into newly restricted non-African country scopes', () => {
    const s = scholarshipInputSchema.parse({
      ...base,
      eligibilityScope: 'COUNTRIES',
      eligibleCountries: ['CA'],
      openToAfricanStudents: true,
      eligibleRegions: ['GLOBAL'],
    });
    expect(s.eligibleRegions).toEqual([]);
    expect(s.openToAfricanStudents).toBe(false);
  });
});
