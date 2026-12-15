import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  assistantPlanSchema,
  assistantRequestSchema,
  assistantResponseSchema,
} from '@scholara/shared';
vi.mock('../repositories/assistant', () => ({
  assistantRepository: { search: vi.fn(), faqs: vi.fn(), count: vi.fn() },
}));
vi.mock('../providers/assistant', () => ({
  assistantProvider: { interpret: vi.fn(), compose: vi.fn() },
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
  vi.mocked(repo.count).mockResolvedValue(0);
  vi.mocked(provider.compose).mockRejectedValue(
    new Error('offline test fallback'),
  );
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
    ).resolves.toHaveProperty('mode', 'BASIC');
  });
});

describe('conversational grounded replies', () => {
  it('greets naturally without pretending that a model was contacted', async () => {
    const response = await askAssistant({
      message: 'hello',
      previousQuestions: [],
    });
    expect(response.mode).toBe('GUIDE');
    expect(response.answer.join(' ')).toContain('Hi!');
    expect(provider.interpret).not.toHaveBeenCalled();
    expect(provider.compose).not.toHaveBeenCalled();
  });
  it('generates an answer to the actual question using current site guidance and approved references', async () => {
    vi.mocked(provider.interpret).mockResolvedValue(plan({ intent: 'USAGE' }));
    vi.mocked(provider.compose).mockResolvedValue({
      answer: [
        'Use the country and degree filters together. You can share the resulting URL.',
      ],
      sourceIds: ['G1'],
    });
    const response = await askAssistant({
      message: 'How can I search for a master’s degree in Germany?',
      previousQuestions: [],
    });
    expect(response.mode).toBe('AI');
    expect(response.answer[0]).toContain('share');
    expect(response.sources).toEqual([
      { title: 'Find Scholarships', href: '/scholarships' },
    ]);
    expect(provider.compose).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('Germany') }),
      expect.arrayContaining([
        expect.objectContaining({
          id: 'G1',
          text: expect.stringContaining('below all scholarship information'),
        }),
      ]),
      expect.any(AbortSignal),
    );
  });
  it('re-reads an earlier selected scholarship, never trusts browser-supplied facts', async () => {
    vi.mocked(provider.interpret).mockResolvedValue(
      plan({ intent: 'SEARCH', selectedResult: 2 }),
    );
    vi.mocked(repo.search).mockResolvedValue([
      {
        slug: 'second-award',
        title: 'Second award',
        providerName: 'Test Provider',
        hostCountry: 'DE',
        englishRequirement: 'NOT_SPECIFIED',
        englishNotes: null,
        coveredItems: [],
        outOfPocketItems: [],
        requiredDocuments: [],
        deadline: null,
      },
    ]);
    vi.mocked(provider.compose).mockResolvedValue({
      answer: [
        'The deadline is Not specified. Check the official portal linked from the listing.',
      ],
      sourceIds: ['L1'],
    });
    const response = await askAssistant({
      message: 'What is the deadline for the second one?',
      previousQuestions: ['Show scholarships'],
      previousScholarshipSlugs: ['first-award', 'second-award'],
    });
    expect(repo.search).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
      'second-award',
    );
    expect(response.sources).toEqual([
      { title: 'Second award', href: '/scholarships/second-award' },
    ]);
    expect(response.answer[0]).toContain('Not specified');
  });
  it('rejects invented citations and falls back to recorded facts visibly', async () => {
    vi.mocked(provider.interpret).mockResolvedValue(plan({ intent: 'USAGE' }));
    vi.mocked(provider.compose).mockResolvedValue({
      answer: ['Invented answer'],
      sourceIds: ['L99'],
    });
    const response = await askAssistant({
      message: 'How does the site work?',
      previousQuestions: [],
    });
    expect(response.mode).toBe('BASIC');
    expect(response.answer.join(' ')).not.toContain('Invented');
    expect(
      assistantRequestSchema.safeParse({
        message: 'private record',
        previousScholarshipSlugs: ['https://private.invalid'],
      }).success,
    ).toBe(false);
  });
});

it('asks for clarification instead of dropping unsupported recommendation requirements', async () => {
  vi.mocked(provider.interpret).mockResolvedValue(
    plan({ unhandledCriteria: ['GPA below 2.0'], intent: 'SEARCH' }),
  );
  const response = await askAssistant({
    message: 'Scholarships that accept GPA below 2.0',
    previousQuestions: [],
  });
  expect(response.mode).toBe('GUIDE');
  expect(response.answer[0]).toContain('GPA below 2.0');
  expect(repo.search).not.toHaveBeenCalled();
});
it('answers a specific document/English follow-up from fresh records when the provider is temporarily unavailable', async () => {
  vi.mocked(provider.interpret).mockRejectedValue(
    new Error('temporary outage'),
  );
  vi.mocked(repo.search).mockResolvedValue([
    {
      slug: 'prior-award',
      title: 'Prior award',
      providerName: 'Provider',
      hostCountry: 'DE',
      englishRequirement: 'REQUIRED',
      englishNotes: null,
      requiredDocuments: [{ key: 'cv', label: 'CV', required: true }],
      coveredItems: [],
      outOfPocketItems: [],
    },
  ]);
  const response = await askAssistant({
    message: 'What documents and English requirements does the first one have?',
    previousQuestions: ['Show current scholarships'],
    previousScholarshipSlugs: ['prior-award'],
  });
  expect(response.mode).toBe('BASIC');
  expect(repo.search).toHaveBeenCalledWith(expect.anything(), 'prior-award');
  expect(response.answer.join(' ')).toContain('CV (required)');
  expect(response.answer.join(' ')).toContain('English requirement: required');
});
it('keeps common site guidance useful and honestly labelled during a provider outage', async () => {
  vi.mocked(provider.interpret).mockRejectedValue(
    new Error('temporary outage'),
  );
  const response = await askAssistant({
    message: 'How does Scholara work?',
    previousQuestions: [],
  });
  expect(response.mode).toBe('BASIC');
  expect(response.answer.join(' ')).toContain(
    'official-site button is below all the information',
  );
  expect(provider.compose).not.toHaveBeenCalled();
  expect(repo.search).not.toHaveBeenCalled();
});

it('answers the Kinyarwanda Kenya follow-up from public results during an AI outage', async () => {
  vi.mocked(provider.interpret).mockRejectedValue(
    new Error('temporary outage'),
  );
  const result = await askAssistant({
    message: 'mwaba mufite buruse zo muri kenya?',
    previousQuestions: ['Muraho!'],
  });
  expect(repo.search).toHaveBeenCalledWith(
    expect.objectContaining({ hostCountry: ['KE'] }),
  );
  expect(repo.search).not.toHaveBeenCalledWith(
    expect.objectContaining({ eligibleCountry: 'KE' }),
  );
  expect(result.mode).toBe('BASIC');
  expect(result.answer[0]).toContain('Nta buruse');
  expect(result.answer[0]).toContain('Kenya');
  expect(result.sources).toContainEqual({
    title: 'Open these search filters',
    href: '/scholarships?hostCountry=KE',
  });
});

it('does not silently discard extra Kinyarwanda search constraints offline', () => {
  expect(basicPlan('mwaba mufite buruse zo muri kenya?').hostCountry).toBe(
    'KE',
  );
  expect(basicPlan('mwaba mufite buruse zo muri kenya nta IELTS?').intent).toBe(
    'OTHER',
  );
});

it('keeps a generated Kinyarwanda follow-up grounded in the Kenya search', async () => {
  vi.mocked(provider.interpret).mockResolvedValue(plan({ hostCountry: 'KE' }));
  vi.mocked(provider.compose).mockResolvedValue({
    answer: ['Nta buruse zo muri Kenya ziboneka kuri Scholara ubu.'],
    sourceIds: ['D1'],
  });
  const result = await askAssistant({
    message: 'mwaba mufite buruse zo muri kenya?',
    previousQuestions: ['Muraho!'],
  });
  expect(result.mode).toBe('AI');
  expect(result.answer[0]).toContain('Nta buruse');
  expect(provider.compose).toHaveBeenCalledWith(
    expect.objectContaining({ previousQuestions: ['Muraho!'] }),
    expect.arrayContaining([expect.objectContaining({ id: 'D1' })]),
    expect.any(AbortSignal),
  );
});
