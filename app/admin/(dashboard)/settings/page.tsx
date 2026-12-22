import { PageHeader } from '@/components/admin/page-header';
import { SettingsForm } from '@/components/admin/settings-form';
import { NotificationChannels } from '@/components/admin/notification-channels';
import { getShopSettings, getSchedule } from '@/lib/settings';
import { listTelegramRecipients, listPushDevices, telegramConfigured } from './actions';

export const metadata = { title: 'Settings' };

export default async function AdminSettingsPage() {
  const [settings, schedule, recipients, devices, tgReady] = await Promise.all([
    getShopSettings(),
    getSchedule(),
    listTelegramRecipients(),
    listPushDevices(),
    telegramConfigured(),
  ]);

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Settings"
        description="Update shop info, toggle customer-facing features, and choose where alerts go."
      />
      <SettingsForm settings={settings} schedule={schedule} />
      <div className="mt-8">
        <NotificationChannels
          telegramConfigured={tgReady}
          initialRecipients={recipients.data ?? []}
          initialDevices={devices.data ?? []}
        />
      </div>
    </div>
  );
}
