import { adminApi, requireAdministrator } from '@/lib/admin';
import { Settings } from '@/components/admin/settings';
export default async function SettingsPage() {
  await requireAdministrator();
  const data = await adminApi<{ autoPublish: boolean }>('/settings');
  return (
    <>
      <h1>Publishing settings</h1>
      <Settings initial={data.autoPublish} />
    </>
  );
}
