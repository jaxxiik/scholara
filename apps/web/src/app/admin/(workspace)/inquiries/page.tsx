import { adminApi, requireAdministrator } from '@/lib/admin';
import { Inquiries, type Inquiry } from '@/components/admin/inquiries';
export default async function InquiryPage() {
  await requireAdministrator();
  return (
    <>
      <h1>Inquiries</h1>
      <p>
        Contact messages are private to administrators. Avoid sharing personal
        information outside the support workflow.
      </p>
      <Inquiries items={await adminApi<Inquiry[]>('/inquiries')} />
    </>
  );
}
