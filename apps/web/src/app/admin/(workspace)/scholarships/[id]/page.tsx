import { adminApi, requireSession } from '@/lib/admin';
import { Editor } from '@/components/admin/editor';
import type { StaffScholarship } from '@scholara/shared';
export default async function Edit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const staff = await requireSession();
  const { id } = await params;
  const scholarship = await adminApi<StaffScholarship>('/scholarships/' + id);
  return (
    <>
      <h1>Edit scholarship</h1>
      <p className="badge">
        Posted by:{' '}
        {scholarship.postedByName ??
          (scholarship.source === 'AI_PIPELINE'
            ? 'Automated pipeline'
            : 'Not specified')}
      </p>
      <Editor role={staff.role} key={scholarship.id} initial={scholarship} />
    </>
  );
}
