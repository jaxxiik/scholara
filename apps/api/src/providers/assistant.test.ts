import { afterEach, expect, it, vi } from 'vitest';
import { assistantPlanSchema } from '@scholara/shared';
import { assistantProvider } from './assistant';
import { JsonLlmProvider } from './llm';
import { config } from '../config';
const original = { ...config };
afterEach(() => {
  Object.assign(config, original);
  vi.restoreAllMocks();
});
it('uses primary then fallback with a constrained schema and bounded output', async () => {
  config.LLM_PROVIDER = 'gemini';
  config.GEMINI_API_KEY = 'synthetic';
  config.GROQ_API_KEY = 'synthetic';
  const plan = assistantPlanSchema.parse(
    Object.fromEntries(
      Object.keys(assistantPlanSchema.shape).map((k) => [
        k,
        k === 'intent' ? 'OTHER' : null,
      ]),
    ),
  );
  const call = vi
    .spyOn(JsonLlmProvider.prototype, 'structured')
    .mockRejectedValueOnce(new Error('quota'))
    .mockResolvedValueOnce(plan);
  expect(
    await assistantProvider.interpret(
      { message: 'test', previousQuestions: [] },
      new AbortController().signal,
    ),
  ).toEqual(plan);
  expect(call).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(call.mock.calls[0][1])).toContain('eligibilityScope');
  expect(call.mock.calls[0][2]).toContain('untrusted');
  expect(call.mock.calls[0][3]).toBe(
    JSON.stringify({ message: 'test', previousQuestions: [] }),
  );
});
it('does not call a provider without keys or continue after cancellation', async () => {
  config.GEMINI_API_KEY = '';
  config.GROQ_API_KEY = '';
  const call = vi.spyOn(JsonLlmProvider.prototype, 'structured');
  await expect(
    assistantProvider.interpret(
      { message: 'test', previousQuestions: [] },
      AbortSignal.abort(),
    ),
  ).rejects.toThrow();
  expect(call).not.toHaveBeenCalled();
});
it('writes conversational replies from supplied public evidence using the existing JSON provider', async () => {
  config.LLM_PROVIDER = 'gemini';
  config.GEMINI_API_KEY = 'synthetic';
  const reply = {
    answer: ['Apply through the official portal linked below the listing.'],
    sourceIds: ['G1'],
  };
  const call = vi
    .spyOn(JsonLlmProvider.prototype, 'structured')
    .mockResolvedValue(reply);
  const evidence = [
    {
      id: 'G1',
      title: 'Find Scholarships',
      href: '/scholarships',
      text: 'Official portal link is below the details.',
    },
  ];
  expect(
    await assistantProvider.compose(
      { message: 'Where do I apply?', previousQuestions: [] },
      evidence,
      new AbortController().signal,
    ),
  ).toEqual(reply);
  expect(call.mock.calls[0][2]).toContain('ONLY the supplied public evidence');
  expect(JSON.parse(call.mock.calls[0][3])).toEqual({
    question: 'Where do I apply?',
    previousQuestions: [],
    evidence,
  });
});
it('retries a temporary provider outage once before switching providers', async () => {
  config.LLM_PROVIDER = 'gemini';
  config.GEMINI_API_KEY = 'synthetic';
  const reply = { answer: ['Check the official portal.'], sourceIds: ['G1'] };
  const call = vi
    .spyOn(JsonLlmProvider.prototype, 'structured')
    .mockRejectedValueOnce(new Error('AI provider request failed (503)'))
    .mockResolvedValueOnce(reply);
  expect(
    await assistantProvider.compose(
      { message: 'Where do I apply?', previousQuestions: [] },
      [
        {
          id: 'G1',
          title: 'Find Scholarships',
          href: '/scholarships',
          text: 'Use the official portal.',
        },
      ],
      new AbortController().signal,
    ),
  ).toEqual(reply);
  expect(call).toHaveBeenCalledTimes(2);
});
