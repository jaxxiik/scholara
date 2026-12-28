import { describe, expect, it } from 'vitest';
import { landingFacts } from './landing-facts';
describe('landing page facts', () => {
  it('counts funding and combines English alternatives', () => {
    expect(
      landingFacts(4, {
        hostCountries: [],
        degreeLevels: {},
        fundingTypes: [{ fundingType: 'FULL', _count: 1 }],
        englishRequirements: [
          { englishRequirement: 'WAIVED', _count: 1 },
          { englishRequirement: 'ALTERNATIVE_ACCEPTED', _count: 2 },
          { englishRequirement: 'NOT_SPECIFIED', _count: 1 },
        ],
      }),
    ).toEqual([
      'There are 4 open listings in this collection.',
      '1 is recorded as fully funded.',
      '3 do not require IELTS or accept other proof of English.',
    ]);
  });
  it('says nothing about facts that are unavailable', () => {
    expect(landingFacts(1, undefined)).toEqual([
      'There is 1 open listing in this collection.',
    ]);
  });
});
