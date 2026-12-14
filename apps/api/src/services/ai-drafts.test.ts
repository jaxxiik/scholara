import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aiFactsSchema,
  aiExtractionSchema,
  scholarshipInputSchema,
} from '@scholara/shared';
vi.mock('../repositories/ai-drafts', () => ({
  aiDraftRepository: { pending: vi.fn(), byId: vi.fn(), approve: vi.fn() },
}));
vi.mock('./newsletter', () => ({
  dispatchAfterPublication: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('./revalidate', () => ({
  revalidate: vi.fn().mockResolvedValue(true),
}));
import { aiDraftRepository as repo } from '../repositories/ai-drafts';
import { aiDraftService } from './ai-drafts';
const extraction = aiExtractionSchema.parse({
  facts: {
    ...Object.fromEntries(
      Object.keys(aiFactsSchema.shape).map((key) => [key, null]),
    ),
    title: 'Sample legacy AI award',
  },
  intakeYear: null,
  confidence: 0.9,
  evidence: [],
});
const legacyFacts = Object.fromEntries(
  Object.entries(extraction.facts).filter(
    ([key]) => key !== 'applicationDetails',
  ),
);
const legacyRow = {
  id: 'legacy-draft',
  sourceUrl: 'https://example.invalid/source',
  extraction: { ...extraction, facts: legacyFacts },
  bannerImageUrl: null,
  status: 'PENDING_REVIEW',
  createdAt: new Date(),
  reviewedAt: null,
};
beforeEach(() => vi.clearAllMocks());
describe('stored AI draft compatibility', () => {
  it('loads old drafts while preserving missing facts as unknown and retaining the original stored JSON', async () => {
    vi.mocked(repo.pending).mockResolvedValue([legacyRow] as never);
    const [draft] = await aiDraftService.pending();
    expect(draft.title).toBe('Sample legacy AI award');
    expect(draft.missing).toContain('applicationDetails');
    expect(draft.draft).not.toHaveProperty('applicationDetails');
    expect(draft.draft).not.toHaveProperty('hostCountry');
    expect(legacyRow.extraction.facts).not.toHaveProperty('applicationDetails');
    expect(draft.confidence).toBe(0.9);
    vi.mocked(repo.byId).mockResolvedValue(legacyRow as never);
    expect((await aiDraftService.detail(legacyRow.id)).id).toBe(legacyRow.id);
  });
  it('preserves newer combined notes and rejects unrelated malformed stored facts', async () => {
    const row = {
      ...legacyRow,
      extraction: {
        ...extraction,
        facts: {
          ...extraction.facts,
          applicationDetails:
            'Tuition is covered; travel costs are Not specified.',
        },
      },
    };
    vi.mocked(repo.byId).mockResolvedValue(row as never);
    expect(
      (await aiDraftService.detail(row.id)).draft.applicationDetails,
    ).toContain('Tuition is covered');
    vi.mocked(repo.byId).mockResolvedValue({
      ...legacyRow,
      extraction: {
        ...legacyRow.extraction,
        facts: { ...legacyFacts, hostCountry: 'ZZ' },
      },
    } as never);
    await expect(aiDraftService.detail(row.id)).rejects.toThrow();
    // Compatibility is limited to persisted records, not relaxed provider validation.
    expect(aiExtractionSchema.safeParse(legacyRow.extraction).success).toBe(
      false,
    );
  });
  it('can validate an old extraction during approval without changing server-owned provenance', async () => {
    vi.mocked(repo.byId).mockResolvedValue(legacyRow as never);
    vi.mocked(repo.approve).mockResolvedValue({
      id: 'published-test',
    } as never);
    const input = scholarshipInputSchema.parse({
      title: 'Sample completed legacy award',
      slug: 'sample-completed-legacy-award',
      providerName: 'Fictional University',
      providerType: 'UNIVERSITY',
      hostCountry: 'DE',
      hostRegion: 'EUROPE',
      degreeLevels: ['MASTER'],
      fundingType: 'FULL',
      englishRequirement: 'NOT_SPECIFIED',
      summary: 'Synthetic approval test only, not a real opportunity.',
      description:
        'This is a fictional test record with source facts completed for review.',
      officialUrl: 'https://example.com/official',
      isSample: true,
    });
    const actor = {
      id: 'synthetic-admin',
      email: 'admin@example.invalid',
      name: 'Synthetic Admin',
      role: 'ADMIN' as const,
    };
    await aiDraftService.approve(legacyRow.id, input, actor);
    expect(repo.approve).toHaveBeenCalledWith(
      legacyRow.id,
      input,
      actor,
      legacyRow.sourceUrl,
      0.9,
    );
  });
});
