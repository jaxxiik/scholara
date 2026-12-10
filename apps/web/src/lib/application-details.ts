import type { ScholarshipInput } from '@scholara/shared';
/** Lossless readable fallback for existing structured records; no facts inferred. */
export function legacyApplicationDetails(
  item: Partial<ScholarshipInput>,
): string {
  const sections: string[] = [];
  const costs = (items: ScholarshipInput['coveredItems']) =>
    items
      .map(
        (i) =>
          `${i.label}: ${i.amount == null ? 'Not specified' : `${i.amount}${i.currency ? ' ' + i.currency : ' (currency not specified)'}`}${i.notes ? ' — ' + i.notes : ''}`,
      )
      .join('\n');
  if (item.coveredItems?.length)
    sections.push('What is covered\n' + costs(item.coveredItems));
  if (item.outOfPocketItems?.length)
    sections.push('What students pay\n' + costs(item.outOfPocketItems));
  if (item.requiredDocuments?.length)
    sections.push(
      'Application documents\n' +
        item.requiredDocuments
          .map(
            (d) =>
              `${d.label} (${d.required ? 'required' : 'optional'})${d.notes ? ' — ' + d.notes : ''}`,
          )
          .join('\n'),
    );
  return sections.join('\n\n');
}
