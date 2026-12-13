import React, { useState } from 'react';
import { Card, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { signIn, changePassword, dbRequest } from '../../services/cloud';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';

export function ChangePasswordForm() {
  const { user, setUser } = useAuthStore();
  const addToast = useNotificationStore((s) => s.addToast);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (next.length < 8) return setError('The new password needs at least 8 characters.');
    if (next !== repeat) return setError('The two new passwords do not match.');
    if (next === current) return setError('Choose a password different from your current one.');

    setError('');
    setBusy(true);
    try {
      await signIn(user.email, current); // confirms it really is this person
      await changePassword(next);
      if (user.mustChangePassword) await dbRequest(`profiles/${user.id}/mustChangePassword`, 'PUT', false);
      setUser({ ...user, mustChangePassword: false });
      setCurrent('');
      setNext('');
      setRepeat('');
      addToast({ type: 'success', message: 'Your password has been changed.' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the password.');
    }
    setBusy(false);
  };

  return (
    <Card className="max-w-md">
      <CardBody>
        <form onSubmit={save} className="space-y-4">
          <Input label="Current password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          <Input label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
          <Input label="Repeat new password" type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} required />
          {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
          <Button variant="primary" type="submit" isLoading={busy} disabled={busy}>Change Password</Button>
        </form>
      </CardBody>
    </Card>
  );
}
