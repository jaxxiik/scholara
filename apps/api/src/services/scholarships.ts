import { dispatchAfterPublication } from './newsletter';
import { dedupeKey } from '../utils/dedupe';
import {
  deadlineState,
  type ScholarshipInput,
  type StaffActor,
} from '@scholara/shared';
import { scholarshipRepository as repo } from '../repositories/scholarships';
import { AppError } from '../errors';
import { revalidate } from './revalidate';
import { config } from '../config';
export async function save(
  input: ScholarshipInput,
  id?: string,
  actor?: StaffActor,
) {
  if (input.bannerImageUrl) {
    const banner = new URL(input.bannerImageUrl);
    const base = config.SUPABASE_URL ? new URL(config.SUPABASE_URL) : null;
    if (
      !base ||
      banner.origin !== base.origin ||
      !banner.pathname.startsWith(
        `/storage/v1/object/public/${config.SUPABASE_STORAGE_BUCKET}/`,
      )
    )
      throw new AppError(
        400,
        'Use a banner uploaded to the configured scholarship image bucket',
      );
  }
  const previous = id ? await repo.byId(id) : null;
  if (id && !previous) throw new AppError(404, 'Scholarship not found');
  if (actor?.role === 'EDITOR') {
    if (input.source !== 'MANUAL' || input.aiConfidence !== null)
      throw new AppError(
        403,
        'Staff submissions must remain manually authored; AI recommendations are created by the discovery pipeline',
      );
    if (!['DRAFT', 'PENDING_REVIEW'].includes(input.status))
      throw new AppError(
        403,
        'Only administrators may publish or archive scholarships',
      );
    if (
      previous &&
      (previous.postedById !== actor.id ||
        !['DRAFT', 'PENDING_REVIEW'].includes(previous.status))
    )
      throw new AppError(404, 'Scholarship not found');
  }
  const data = {
    ...input,
    ...(!id && actor
      ? {
          postedBy: { connect: { id: actor.id } },
          postedByName: actor.name ?? actor.email,
        }
      : {}),
    deadline: input.deadline ? new Date(input.deadline) : null,
    dedupeKey: dedupeKey(input),
    publishedAt:
      input.status === 'PUBLISHED'
        ? (previous?.publishedAt ?? new Date())
        : (previous?.publishedAt ?? null),
    ...(previous && previous.officialUrl !== input.officialUrl
      ? { linkVerifiedAt: null, linkCheckFailedAt: null }
      : {}),
  };
  const item = id
    ? actor?.role === 'EDITOR'
      ? await repo.updateOwned(id, actor.id, data)
      : await repo.update(id, data)
    : await repo.create(data);
  if (item.status === 'PUBLISHED' && !item.isSample)
    await dispatchAfterPublication();
  const cacheRefreshed = await revalidate();
  return { item, cacheRefreshed };
}
export async function remove(id: string) {
  await repo.remove(id);
  await revalidate();
}
export async function publicDetail(slug: string) {
  const item = await repo.bySlug(slug);
  if (
    !item ||
    item.status !== 'PUBLISHED' ||
    (config.NODE_ENV === 'production' && item.isSample)
  )
    throw new AppError(404, 'Scholarship not found');
  if (deadlineState(item) === 'gone')
    throw new AppError(410, 'This scholarship closed more than 30 days ago');
  return publicRecord(item);
}

export async function related(slug: string) {
  return (await repo.related(await publicDetail(slug))).map(publicRecord);
}

export function publicRecord<
  T extends { postedById?: string | null; postedByName?: string | null },
>(record: T) {
  const { postedById: _id, postedByName: _name, ...result } = record;
  void _id;
  void _name;
  return result;
}
export async function staffDetail(id: string, actor: StaffActor) {
  const item = await repo.byId(id);
  if (
    !item ||
    (actor.role === 'EDITOR' &&
      (item.postedById !== actor.id ||
        !['DRAFT', 'PENDING_REVIEW'].includes(item.status)))
  )
    throw new AppError(404, 'Scholarship not found');
  return item;
}
export async function verify(id: string) {
  const item = await repo.byId(id);
  if (!item) throw new AppError(404, 'Scholarship not found');
  const { verifyLink } = await import('./ingestion');
  const success = await verifyLink(
    item.officialUrl,
    AbortSignal.timeout(25000),
  );
  const updated = await repo.verifyResult(id, item.officialUrl, success);
  if (!updated.count)
    throw new AppError(409, 'Official URL changed; check it again');
  await revalidate();
  return { verified: success };
}
