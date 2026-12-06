import { adminApi, requireAdministrator } from '@/lib/admin';
import { Moderation } from '@/components/admin/moderation';
import type { StaffScholarship } from '@scholara/shared';
export default async function ModerationPage() {
  await requireAdministrator();
  const items = await adminApi<StaffScholarship[]>('/moderation');
  return (
    <>
      <h1>Moderation queue</h1>
      <p className="muted">
        Review source links, eligibility and costs before approving.
      </p>
      <Moderation items={items} />
    </>
  );
}
