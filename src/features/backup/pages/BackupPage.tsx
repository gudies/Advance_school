import React, { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { PageWrapper } from '../../../components/layout/PageWrapper';
import { Card, CardBody, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { makeBackup, readBackup, restoreBackup, countRecords } from '../../../services/backup';
import { useAuthStore } from '../../../stores/authStore';
import { useNotificationStore } from '../../../stores/notificationStore';
import { useConfirmationStore } from '../../../stores/confirmationStore';

export default function BackupPage() {
  const { user } = useAuthStore();
  const addToast = useNotificationStore((s) => s.addToast);
  const askConfirm = useConfirmationStore((s) => s.askConfirm);
  const [busy, setBusy] = useState(false);

  const fail = (error: unknown) => addToast({ type: 'error', message: error instanceof Error ? error.message : 'Something went wrong.' });

  const download = async () => {
    setBusy(true);
    try {
      const backup = await makeBackup(user!);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' }));
      link.download = `school-backup-${backup.createdAt.slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      addToast({ type: 'success', message: `Backup of ${countRecords(backup)} records downloaded.` });
    } catch (error) {
      fail(error);
    }
    setBusy(false);
  };

  const restore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const backup = readBackup(await file.text());
      askConfirm({
        title: 'Restore this backup?',
        message: `${countRecords(backup)} records saved on ${new Date(backup.createdAt).toLocaleString('en-GB')} will be put back. Changes made to those records since then will be overwritten. Records added since then are kept.`,
        confirmLabel: 'Restore',
        type: 'warning',
        onConfirm: async () => {
          setBusy(true);
          try {
            const failed = await restoreBackup(backup, user!);
            addToast(failed
              ? { type: 'error', message: `${failed} records could not be saved. Check your connection and restore again.`, duration: 0 }
              : { type: 'success', message: 'Backup restored.' });
          } catch (error) {
            fail(error);
          }
          setBusy(false);
        },
      });
    } catch (error) {
      fail(error);
    }
  };

  return (
    <PageWrapper title="Backup & Restore" subtitle="Keep a copy of the school's records, and put them back if something goes wrong.">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Backup</CardTitle></CardHeader>
          <CardBody className="space-y-4">
            <p className="text-sm text-secondary">Downloads students, staff, attendance, academics, fees, payments and messages as one file. Logins and the audit log are not included.</p>
            <p className="text-sm text-secondary">The file is not encrypted. Keep it somewhere private.</p>
            <Button variant="primary" onClick={download} disabled={busy}><Download className="h-4 w-4 mr-2" />Download Backup</Button>
          </CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle>Restore</CardTitle></CardHeader>
          <CardBody className="space-y-4">
            <p className="text-sm text-secondary">Choose a backup file. You will be asked to confirm before anything changes.</p>
            <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold border border-border-secondary rounded-lg px-4 py-2">
              <Upload className="h-4 w-4" />{busy ? 'Please wait...' : 'Choose Backup File'}
              <input type="file" accept="application/json,.json" className="hidden" onChange={restore} disabled={busy} />
            </label>
          </CardBody>
        </Card>
      </div>
    </PageWrapper>
  );
}
