import { adminApi, requireAdministrator } from '@/lib/admin';
import { FaqManager } from '@/components/admin/faq-manager';
import type { FaqEntry } from '@scholara/shared';
export default async function FAQs() {
  await requireAdministrator();
  return (
    <>
      <h1>Manage FAQs</h1>
      <p>Only published answers appear on the public FAQ page.</p>
      <FaqManager items={await adminApi<FaqEntry[]>('/faqs')} />
    </>
  );
}
