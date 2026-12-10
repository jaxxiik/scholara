import { AiDraftList } from '@/components/admin/ai-drafts';
import type { AiDraftView } from '@scholara/shared';
import { adminApi, requireSession } from '@/lib/admin';
import { Recommendations } from '@/components/admin/recommendations';
import type { StaffScholarship } from '@scholara/shared';
export default async function Page() {
  await requireSession();
  const [items, drafts] = await Promise.all([
    adminApi<StaffScholarship[]>('/recommendations'),
    adminApi<AiDraftView[]>('/ai-drafts'),
  ]);
  return (
    <>
      <h1>AI Recommendations</h1>
      <p>
        A shared queue for Admin and staff. Once either reviewer approves or
        rejects a recommendation, it leaves both pending queues. This page
        refreshes every 15 seconds.
      </p>
      <AiDraftList items={drafts} />
      {(items.length > 0 || drafts.length === 0) && (
        <Recommendations items={items} />
      )}
    </>
  );
}
