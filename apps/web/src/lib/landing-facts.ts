import type { FilterFacets } from '@scholara/shared';
/** Plain sentences built only from recorded listing facts. */
export function landingFacts(
  total: number,
  facets: FilterFacets | undefined,
): string[] {
  const facts = [
    total === 1
      ? 'There is 1 open listing in this collection.'
      : `There are ${total} open listings in this collection.`,
  ];
  if (!facets) return facts;
  const full =
    facets.fundingTypes.find((v) => v.fundingType === 'FULL')?._count ?? 0;
  const flexible = facets.englishRequirements
    .filter((v) =>
      ['WAIVED', 'ALTERNATIVE_ACCEPTED'].includes(v.englishRequirement),
    )
    .reduce((sum, v) => sum + v._count, 0);
  if (full)
    facts.push(
      `${full} ${full === 1 ? 'is' : 'are'} recorded as fully funded.`,
    );
  if (flexible)
    facts.push(
      `${flexible} ${flexible === 1 ? 'does' : 'do'} not require IELTS or ${flexible === 1 ? 'accepts' : 'accept'} other proof of English.`,
    );
  return facts;
}
