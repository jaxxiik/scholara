import { adminApi, requireSession } from '@/lib/admin';
import { Editor } from '@/components/admin/editor';
import type { AiDraftView } from '@scholara/shared';
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireSession();
  const { id } = await params;
  const item = await adminApi<AiDraftView>('/ai-drafts/' + id);
  return (
    <>
      <h1>Complete & approve AI discovery</h1>
      <p className="notice">
        This is an unpublished AI draft. Required facts must be checked against
        the official provider. Optional unknown values stay blank. Approval
        publishes once and removes this draft from both review queues.
      </p>
      <p>Not specified in source: {item.missing.join(', ')}.</p>
      <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
        Read discovery source ↗
      </a>
      <Editor draft={item.draft} role={actor.role} aiDraftId={item.id} />
    </>
  );
}
