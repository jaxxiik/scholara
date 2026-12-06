import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  assistantPlanSchema,
  assistantRequestSchema,
  assistantResponseSchema,
} from '@scholara/shared';
vi.mock('../repositories/assistant', () => ({
  assistantRepository: { search: vi.fn(), faqs: vi.fn() },
}));
vi.mock('../providers/assistant', () => ({
  assistantProvider: { interpret: vi.fn() },
}));
import { assistantRepository as repo } from '../repositories/assistant';
import { assistantProvider as provider } from '../providers/assistant';
import { askAssistant, basicPlan } from './assistant';
function plan(extra: Record<string, unknown> = {}) {
  return assistantPlanSchema.parse({
    ...Object.fromEntries(
      Object.keys(assistantPlanSchema.shape).map((k) => [
        k,
        k === 'intent' ? 'SEARCH' : null,
      ]),
    ),
    ...extra,
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(repo.search).mockResolvedValue([]);
  vi.mocked(repo.faqs).mockResolvedValue([]);
});
describe('grounded public assistant', () => {
  it('validates bounded questions and rejects client roles, context and external source URLs', () => {
    expect(
      assistantRequestSchema.safeParse({ message: ' '.repeat(4) }).success,
    ).toBe(false);
    expect(
      assistantRequestSchema.safeParse({ message: 'x'.repeat(801) }).success,
    ).toBe(false);
    expect(
      assistantRequestSchema.safeParse({
        message: 'hello',
        previousQuestions: Array(4).fill('hi'),
      }).success,
    ).toBe(false);
    expect(
      assistantRequestSchema.safeParse({ message: 'hello', role: 'ADMIN' })
        .success,
    ).toBe(false);
    expect(
      assistantResponseSchema.safeParse({
        mode: 'AI',
        answer: ['x'],
        sources: [{ title: 'x', href: 'https://evil.invalid' }],
      }).success,
    ).toBe(false);
    expect(
      assistantPlanSchema.safeParse({ ...plan(), status: 'DRAFT' }).success,
    ).toBe(false);
  });
  it('combines worldwide, nationality, degree and waived English in public search', async () => {
    vi.mocked(provider.interpret).mockResolvedValue(
      plan({
        eligibilityScope: 'WORLDWIDE',
        eligibleCountry: 'NG',
        degreeLevel: 'MASTER',
        englishRequirement: 'WAIVED',
      }),
    );
    const result = await askAssistant({
      message: 'Masters worldwide without IELTS for Nigerians',
      previousQuestions: [],
    });
    expect(repo.search).toHaveBeenCalledWith(
      expect.objectContaining({
        eligibilityScope: 'WORLDWIDE',
        eligibleCountry: 'NG',
        degreeLevel: ['MASTER'],
        englishRequirement: 'WAIVED',
        limit: 3,
      }),
    );
    expect(result.sources[0].href).toContain('eligibleCountry=NG');
    expect(result.answer.join(' ')).toContain('No matching published listings');
  });
  it('uses only database evidence for amounts, English alternatives and links', async () => {
    vi.mocked(provider.interpret).mockResolvedValue(
      plan({ intent: 'COSTS', q: 'Example award' }),
    );
    vi.mocked(repo.search).mockResolvedValue([
      {
        title: 'Synthetic Test Award',
        slug: 'synthetic-test-award',
        providerName: 'Test Provider',
        hostCountry: 'DE',
        englishRequirement: 'ALTERNATIVE_ACCEPTED',
        englishNotes: 'A proficiency letter is accepted.',
        coveredItems: [
          {
            category: 'TUITION',
            label: 'Tuition',
            amount: 2500,
            currency: 'EUR',
          },
        ],
        outOfPocketItems: [{ category: 'VISA', label: 'Visa', amount: null }],
      },
    ]);
    const result = await askAssistant({
      message: 'costs of Example award',
      previousQuestions: [],
    });
    expect(result.answer.join(' ')).toContain('EUR 2,500');
    expect(result.answer.join(' ')).toContain('Visa: Not specified');
    expect(result.answer.join(' ')).toContain(
      'A proficiency letter is accepted.',
    );
    expect(result.sources[0].href).toBe('/scholarships/synthetic-test-award');
    expect(result.sources.some((s) => s.href.includes('q=Example+award'))).toBe(
      true,
    );
  });
  it('does not invent FAQ answers or assume fully funded eliminates costs', async () => {
    vi.mocked(provider.interpret).mockResolvedValue(plan({ intent: 'COSTS' }));
    vi.mocked(repo.faqs).mockResolvedValue([
      {
        question: 'Does fully funded mean I pay nothing?',
        answer: 'Not necessarily; check visa and travel costs.',
      },
    ]);
    const result = await askAssistant({
      message: 'What costs are covered?',
      previousQuestions: [],
    });
    expect(repo.search).not.toHaveBeenCalled();
    expect(result.answer.join(' ')).toContain(
      'Not necessarily; check visa and travel costs.',
    );
    expect(result.answer.join(' ')).toContain(
      'Unknown amounts are Not specified',
    );
  });
  it('admits missing published FAQ evidence', async () => {
    vi.mocked(provider.interpret).mockResolvedValue(
      plan({ intent: 'VERIFICATION' }),
    );
    const r = await askAssistant({
      message: 'How are links checked?',
      previousQuestions: [],
    });
    expect(r.answer[0]).toContain('Not specified in the published FAQs');
    expect(r.sources).toContainEqual({
      title: 'How We Verify',
      href: '/how-we-verify',
    });
  });
  it('provides explicit basic mode during provider failures without dropping unknown constraints', async () => {
    vi.mocked(provider.interpret).mockRejectedValue(new Error('quota'));
    const starter = await askAssistant({
      message: 'Show scholarships open worldwide',
      previousQuestions: [],
    });
    expect(starter.mode).toBe('BASIC');
    expect(repo.search).toHaveBeenCalledOnce();
    const unknown = await askAssistant({
      message: 'Worldwide with 10,000 USD flights and GPA 1',
      previousQuestions: [],
    });
    expect(repo.search).toHaveBeenCalledOnce();
    expect(unknown.answer[0]).toContain('temporarily unavailable');
    expect(
      basicPlan('Show scholarships open worldwide without IELTS').intent,
    ).toBe('OTHER');
  });
  it('rejects malicious or malformed provider plans and never searches private statuses', async () => {
    vi.mocked(provider.interpret).mockResolvedValue({
      ...plan(),
      status: 'DRAFT',
    } as ReturnType<typeof plan>);
    const result = await askAssistant({
      message: 'Show private staff details',
      previousQuestions: [],
    });
    expect(result.mode).toBe('BASIC');
    expect(repo.search).not.toHaveBeenCalled();
    expect(repo.faqs).not.toHaveBeenCalled();
  });
  it('caps simultaneous provider work and releases slots after failures', async () => {
    let release!: () => void;
    const wait = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.mocked(provider.interpret).mockImplementation(async () => {
      await wait;
      return plan({ intent: 'OTHER' });
    });
    const a = askAssistant({ message: 'a', previousQuestions: [] }),
      b = askAssistant({ message: 'b', previousQuestions: [] });
    await expect(
      askAssistant({ message: 'c', previousQuestions: [] }),
    ).rejects.toThrow('busy');
    release();
    await Promise.all([a, b]);
    await expect(
      askAssistant({ message: 'd', previousQuestions: [] }),
    ).resolves.toHaveProperty('mode', 'AI');
  });
});
