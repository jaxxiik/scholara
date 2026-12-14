import { dispatchAfterPublication } from './newsletter';
import {
  aiExtractionSchema,
  z,
  scholarshipFields,
  type AiDraftView,
  type ScholarshipInput,
  type StaffActor,
} from '@scholara/shared';
import { aiDraftRepository as repo } from '../repositories/ai-drafts';
import { reviewDraft } from './extraction';
import { AppError } from '../errors';
import { revalidate } from './revalidate';
import { assertStoredBanner } from './recommendations';
import { publicUrl } from './safe-fetch';
// Persisted drafts created before combined notes existed keep that new fact
// explicitly unknown. New provider output still uses the unchanged strict schema.
function storedExtraction(value: unknown) {
  const record = z
    .object({ facts: z.record(z.unknown()) })
    .passthrough()
    .parse(value);
  return aiExtractionSchema.parse({
    ...record,
    facts: { applicationDetails: null, ...record.facts },
  });
}
function view(
  row: NonNullable<Awaited<ReturnType<typeof repo.byId>>>,
): AiDraftView {
  const extraction = storedExtraction(row.extraction);
  return {
    id: row.id,
    sourceUrl: row.sourceUrl,
    title: extraction.facts.title ?? 'Title not specified',
    confidence: extraction.confidence,
    bannerImageUrl: row.bannerImageUrl,
    missing: Object.entries(extraction.facts)
      .filter(([, v]) => v === null)
      .map(([k]) => k),
    draft: scholarshipFields.partial().parse({
      ...reviewDraft(extraction, row.sourceUrl, 'AI_PIPELINE'),
      bannerImageUrl: row.bannerImageUrl,
    }),
  };
}
export const aiDraftService = {
  async pending() {
    return (await repo.pending()).map(view);
  },
  async detail(id: string) {
    const row = await repo.byId(id);
    if (!row) throw new AppError(404, 'This AI draft is no longer pending');
    return view(row);
  },
  async reject(id: string) {
    const result = await repo.reject(id);
    if (!result.count)
      throw new AppError(409, 'Another reviewer already handled this draft');
    return result;
  },
  async approve(id: string, input: ScholarshipInput, actor: StaffActor) {
    const row = await repo.byId(id);
    if (!row)
      throw new AppError(409, 'Another reviewer already handled this draft');
    publicUrl(input.officialUrl);
    if (input.bannerImageUrl) assertStoredBanner(input.bannerImageUrl);
    const extraction = storedExtraction(row.extraction);
    const item = await repo.approve(
      id,
      input,
      actor,
      row.sourceUrl,
      extraction.confidence,
    );
    await dispatchAfterPublication();
    const cacheRefreshed = await revalidate();
    return { item, cacheRefreshed };
  },
};
