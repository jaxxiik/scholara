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
