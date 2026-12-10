import { dispatchAfterPublication } from './newsletter';
import { recommendationRepository as repo } from '../repositories/recommendations';
import { AppError } from '../errors';
import { config } from '../config';
import { revalidate } from './revalidate';
export function assertStoredBanner(value: string) {
  const url = new URL(value);
  const base = config.SUPABASE_URL ? new URL(config.SUPABASE_URL) : null;
  if (
    !base ||
    url.origin !== base.origin ||
    !url.pathname.startsWith(
      `/storage/v1/object/public/${config.SUPABASE_STORAGE_BUCKET}/`,
    )
  )
    throw new AppError(
      400,
      'Upload a scholarship image to the configured Storage bucket',
    );
}
export const recommendationService = {
  pending: repo.pending,
  async detail(id: string) {
    const item = await repo.byId(id);
    if (!item)
      throw new AppError(404, 'This recommendation is no longer pending');
    return item;
  },
  async moderate(id: string, approve: boolean) {
    const result = await repo.moderate(id, approve);
    if (!result.count)
      throw new AppError(
        409,
        'Another reviewer already handled this recommendation',
      );
    if (approve) await dispatchAfterPublication();
    await revalidate();
    return result;
  },
  async banner(id: string, url: string) {
    assertStoredBanner(url);
    const result = await repo.banner(id, url);
    if (!result.count)
      throw new AppError(409, 'This recommendation is no longer pending');
    return result;
  },
  async status() {
    return {
      ...(await repo.status()),
      provider: config.LLM_PROVIDER,
      model:
        config.LLM_PROVIDER === 'gemini'
          ? config.GEMINI_MODEL
          : config.GROQ_MODEL,
      configured:
        config.LLM_PROVIDER === 'gemini'
          ? !!config.GEMINI_API_KEY || !!config.GROQ_API_KEY
          : !!config.GROQ_API_KEY,
      reviewRequired: true,
    };
  },
};
