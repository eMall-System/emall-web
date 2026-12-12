'use client';

import { useEffect, useState } from 'react';
import { userAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Ban, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { ActivityEntry, UserListItem } from '@/lib/authTypes';
import ActivityList from './ActivityList';
import ReasonDialog from './ReasonDialog';
import { formatDateTime } from './InfoRequestBadge';

const DELIVERER_STATUS: Record<NonNullable<UserListItem['delivererStatus']>, string> = {
  'not-submitted': "Hasn't applied yet",
  pending: 'Application pending (review it in the Deliverers tab)',
  approved: 'Approved to deliver',
  rejected: 'Application rejected',
};

export function UserStatusBadge({ active }: { active: boolean }) {
  return active ? (
    <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Active</Badge>
  ) : (
    <Badge className="bg-gray-200 text-gray-700 hover:bg-gray-200">Deactivated</Badge>
  );
}

interface UserDetailDialogProps {
  user: UserListItem | null;
  onClose: () => void;
  /** Called after deactivate/reactivate so the list can refresh. */
  onChanged: () => void;
}

export default function UserDetailDialog({ user, onClose, onChanged }: UserDetailDialogProps) {
  const [history, setHistory] = useState<ActivityEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [confirmReactivate, setConfirmReactivate] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setHistory([]);
    setConfirmReactivate(false);
    // History is secondary: if it fails to load, the section just stays empty.
    userAPI
      .getHistory(user.userID)
      .then((h) => !cancelled && setHistory(h))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) return null;
  const u = user;
  const isPackager = u.type === 'Packager';

  const run = async (action: 'deactivate' | 'reactivate', reason?: string) => {
    setBusy(true);
    try {
      const response = action === 'deactivate' ? await userAPI.deactivate(u.userID, reason!) : await userAPI.reactivate(u.userID);

      if (response.statusCode !== 200) {
        toast.error(response.message || 'Action failed.');
        return;
      }

      toast.success(response.message);
      setDeactivating(false);
      onChanged();
      onClose();
    } catch (error: any) {
      console.error(`[UserDetailDialog] ${action} error:`, error);
      toast.error(error.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const fields: { label: string; value: string }[] = [
    { label: 'Type', value: u.type },
    { label: 'Email', value: u.email },
    { label: 'Phone', value: u.phone || 'N/A' },
    ...(u.delivererStatus ? [{ label: 'Deliverer status', value: DELIVERER_STATUS[u.delivererStatus] }] : []),
    ...(isPackager
      ? [
          { label: 'Branch', value: u.branchName || 'N/A' },
          { label: 'Username', value: u.packagerUsername || 'N/A' },
        ]
      : []),
    { label: 'Signed up', value: formatDateTime(u.accountCreated) },
  ];

  return (
    <>
      <Dialog open={!deactivating} onOpenChange={(open) => !open && !busy && onClose()}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2 text-gray-900">
              {u.fullNames}
              <UserStatusBadge active={u.active} />
            </DialogTitle>
            <DialogDescription>
              {isPackager
                ? `Packagers are managed by their branch${u.branchName ? ` (${u.branchName})` : ''}: only the branch can deactivate or reactivate them.`
                : u.active
                  ? 'Deactivating signs them out of the app straight away and stops them signing in.'
                  : "This account is deactivated: they can't sign in to the app."}
            </DialogDescription>
          </DialogHeader>

          <dl className="divide-y text-sm">
            {fields.map((f) => (
              <div key={f.label} className="flex justify-between gap-4 py-2">
                <dt className="text-gray-500">{f.label}</dt>
                <dd className="text-gray-900 font-medium text-right break-all">{f.value}</dd>
              </div>
            ))}
          </dl>

          {history.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-900">History</h3>
              <ActivityList entries={history} hideTarget />
            </div>
          )}

          {!isPackager &&
            (confirmReactivate ? (
              <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                <p className="text-sm text-gray-700">
                  Reactivate {u.fullNames}'s account? They'll be able to sign in again and will be notified by email.
                </p>
                <div className="mt-3 flex justify-end gap-2">
                  <Button variant="outline" disabled={busy} onClick={() => setConfirmReactivate(false)}>
                    Cancel
                  </Button>
                  <Button disabled={busy} onClick={() => run('reactivate')} className="bg-green-600 hover:bg-green-700">
                    {busy ? 'Working...' : 'Reactivate'}
                  </Button>
                </div>
              </div>
            ) : (
              <DialogFooter>
                {u.active ? (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => setDeactivating(true)}
                    className="flex items-center text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                  >
                    <Ban className="mr-2 h-4 w-4" />
                    Deactivate
                  </Button>
                ) : (
                  <Button variant="outline" disabled={busy} onClick={() => setConfirmReactivate(true)} className="flex items-center">
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Reactivate
                  </Button>
                )}
              </DialogFooter>
            ))}
        </DialogContent>
      </Dialog>

      <ReasonDialog
        open={deactivating}
        title="Deactivate account?"
        description={`${u.fullNames} will be signed out of the app straight away and won't be able to sign in. They'll be emailed the reason below. You can reactivate the account later.`}
        label="Reason"
        placeholder="e.g. Repeatedly cancelled orders after collection was arranged."
        confirmLabel="Deactivate"
        confirmClassName="bg-red-600 hover:bg-red-700"
        required
        busy={busy}
        onConfirm={(text) => run('deactivate', text)}
        onCancel={() => setDeactivating(false)}
      />
    </>
  );
}
