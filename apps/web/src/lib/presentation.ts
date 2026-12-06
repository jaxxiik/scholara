import type { Scholarship } from '@scholara/shared';
import { previewAwards } from '@scholara/shared';
export function presentScholarship(s: Scholarship): Scholarship {
  if (!s.isSample) return s;
  const seed = /^sample-university-masters-award-(\d+)$/.exec(s.slug);
  if (!seed)
    return {
      ...s,
      title: s.title
        .replace(/\s*\(FAKE DEMO\)/gi, '')
        .replace(/FAKE TEST FIXTURE\s*[—-]\s*/gi, 'Preview: '),
      summary: s.summary.replace(/FAKE SAMPLE:\s*/gi, ''),
    };
  const [title, providerName] =
    previewAwards[(Number(seed[1]) - 1) % previewAwards.length];
  return {
    ...s,
    title,
    providerName,
    summary:
      'Explore postgraduate study with clear eligibility, transparent funding and an application checklist—all in one place.',
    description:
      '### A preview of your next chapter\n\nThis fictional scholarship demonstrates how Scholara presents funding, eligibility and application requirements. It is not an application opportunity.\n\nUse the cost breakdown and document checklist to explore the experience.',
    coveredItems: s.coveredItems.map((v) => ({
      ...v,
      label: v.label.replace(
        'Sample tuition support — not a real offer',
        'Tuition support',
      ),
    })),
    outOfPocketItems: s.outOfPocketItems.map((v) => ({
      ...v,
      label: v.label.replace('Sample visa cost — amount unknown', 'Visa costs'),
    })),
    englishNotes: 'Illustrative eligibility information for this preview.',
    tags: ['preview'],
  };
}
