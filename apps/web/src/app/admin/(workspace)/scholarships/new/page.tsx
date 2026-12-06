import { requireSession } from '@/lib/admin';
import { Editor } from '@/components/admin/editor';
import { MagicEditor } from '@/components/admin/magic-editor';
export default async function NewScholarship() {
  const staff = await requireSession();
  return (
    <>
      <h1>New scholarship</h1>
      {staff.role === 'ADMIN' ? <MagicEditor /> : <Editor role="EDITOR" />}
    </>
  );
}
