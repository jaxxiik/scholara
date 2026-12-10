import { adminApi, requireSession } from '@/lib/admin';
import { Recommendations } from '@/components/admin/recommendations';
import type { StaffScholarship } from '@scholara/shared';
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireSession();
  const { id } = await params;
  const item = await adminApi<StaffScholarship>('/recommendations/' + id);
  return (
    <>
      <h1>Review AI recommendation</h1>
      <Recommendations items={[item]} detail />
    </>
  );
}
