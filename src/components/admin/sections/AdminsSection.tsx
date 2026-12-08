'use client';

import { useCallback, useEffect, useState } from 'react';
import { adminAPI } from '@/lib/api';
import { AdminAccount, ActivityEntry } from '@/lib/authTypes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { RefreshCw, UserPlus, ChevronRight, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import ActivityList from '../shared/ActivityList';
import { formatDateTime } from '../shared/InfoRequestBadge';

const ACTIVITY_PAGE = 50;

// Super admin only. The tab is hidden from other admins, and the API refuses them anyway.
export default function AdminsSection() {
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [activityDone, setActivityDone] = useState(false);
  const [activityLoading, setActivityLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<AdminAccount | null>(null);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    try {
      setAdmins(await adminAPI.getAdmins());
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to load admins');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadActivity = useCallback(async (skip: number) => {
    setActivityLoading(true);
    try {
      const page = await adminAPI.getActivity(skip, ACTIVITY_PAGE);
      setActivity((current) => (skip === 0 ? page : [...current, ...page]));
      setActivityDone(page.length < ACTIVITY_PAGE);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to load activity');
    } finally {
      setActivityLoading(false);
    }
  }, []);

  const refresh = useCallback(() => {
    loadAdmins();
    loadActivity(0);
  }, [loadAdmins, loadActivity]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Admins</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={refresh} disabled={loading} className="flex items-center">
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setAdding(true)} className="flex items-center">
            <UserPlus className="mr-2 h-4 w-4" />
            Add Admin
          </Button>
        </div>
      </div>

      <Card className="bg-white rounded-lg border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Username</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="hidden md:table-cell">Last sign-in</TableHead>
              <TableHead className="w-24" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-gray-500">
                  Loading admins...
                </TableCell>
              </TableRow>
            ) : (
              admins.map((a) => (
                <TableRow
                  key={a.adminID}
                  className={a.isSuperAdmin ? '' : 'hover:bg-gray-50 cursor-pointer'}
                  onClick={() => !a.isSuperAdmin && setSelected(a)}
                >
                  <TableCell className="font-medium">
                    <div className="flex flex-wrap items-center gap-2">
                      {a.username}
                      <AdminBadges admin={a} />
                    </div>
                  </TableCell>
                  <TableCell className="break-all">{a.email}</TableCell>
                  <TableCell className="hidden md:table-cell text-gray-600">
                    {a.lastLoginAt ? formatDateTime(a.lastLoginAt) : 'Never'}
                  </TableCell>
                  <TableCell>
                    {!a.isSuperAdmin && (
                      <Button variant="ghost" size="sm" className="flex items-center text-gray-600">
                        Manage
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <div>
        <h2 className="text-lg font-medium text-gray-900 mb-4">Activity</h2>
        <Card className="bg-white rounded-lg border shadow-sm p-5 space-y-4">
          <ActivityList entries={activity} emptyText="No activity recorded yet." />
          {!activityDone && activity.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              disabled={activityLoading}
              onClick={() => loadActivity(activity.length)}
            >
              {activityLoading ? 'Loading...' : 'Load more'}
            </Button>
          )}
        </Card>
      </div>

      <AddAdminDialog open={adding} onClose={() => setAdding(false)} onAdded={refresh} />
      <ManageAdminDialog admin={selected} onClose={() => setSelected(null)} onChanged={refresh} />
    </div>
  );
}

function AdminBadges({ admin }: { admin: AdminAccount }) {
  return (
    <>
      {admin.isSuperAdmin && (
        <Badge className="bg-gray-900 text-white hover:bg-gray-900 flex items-center gap-1">
          <ShieldCheck className="h-3 w-3" /> Super admin
        </Badge>
      )}
      {!admin.active && <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Deactivated</Badge>}
      {admin.active && admin.isTempPassword && (
        <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Temporary password</Badge>
      )}
    </>
  );
}

function AddAdminDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setUsername('');
      setEmail('');
    }
  }, [open]);

  const validUsername = /^[A-Za-z0-9._-]{3,50}$/.test(username.trim());
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const submit = async () => {
    setBusy(true);
    try {
      const res = await adminAPI.addAdmin(username.trim(), email.trim());
      toast.success(res.message);
      onAdded();
      onClose();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to add admin');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader>
          <DialogTitle className="text-gray-900">Add an admin</DialogTitle>
          <DialogDescription>
            They&apos;ll get an email with a temporary password and must choose their own when they first sign in.
            New admins can review registrations but can&apos;t manage other admins.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="new-admin-username">Username</Label>
            <Input
              id="new-admin-username"
              value={username}
              maxLength={50}
              placeholder="e.g. thandi.m"
              onChange={(e) => setUsername(e.target.value)}
              disabled={busy}
            />
            <p className="text-xs text-gray-500">3-50 characters: letters, numbers, dots, dashes or underscores.</p>
          </div>
          <div className="space-y-1">
            <Label htmlFor="new-admin-email">Email</Label>
            <Input
              id="new-admin-email"
              type="email"
              value={email}
              maxLength={100}
              placeholder="name@example.com"
              onChange={(e) => setEmail(e.target.value)}
              disabled={busy}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy} className="border-gray-300 text-gray-700">
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy || !validUsername || !validEmail}>
            {busy ? 'Adding...' : 'Add Admin'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type ManageAction = 'deactivate' | 'reactivate' | 'reset' | 'signout' | 'email';

const CONFIRM: Record<Exclude<ManageAction, 'email'>, { title: string; body: (u: string) => string; label: string; danger?: boolean }> = {
  deactivate: {
    title: 'Deactivate admin?',
    body: (u) => `${u} will be signed out immediately and won't be able to sign in until reactivated.`,
    label: 'Deactivate',
    danger: true,
  },
  reactivate: {
    title: 'Reactivate admin?',
    body: (u) => `${u} will be able to sign in again with their existing password.`,
    label: 'Reactivate',
  },
  reset: {
    title: 'Reset password?',
    body: (u) => `${u} will be signed out and emailed a new temporary password. Their current password stops working.`,
    label: 'Reset Password',
    danger: true,
  },
  signout: {
    title: 'Sign out everywhere?',
    body: (u) => `All of ${u}'s sessions end now. Their account stays active and they can sign in again.`,
    label: 'Sign Out',
  },
};

function ManageAdminDialog({
  admin,
  onClose,
  onChanged,
}: {
  admin: AdminAccount | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [confirming, setConfirming] = useState<Exclude<ManageAction, 'email'> | null>(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState<ManageAction | null>(null);

  useEffect(() => {
    setConfirming(null);
    setEmail(admin?.email ?? '');
  }, [admin]);

  if (!admin) return null;

  const run = async (action: ManageAction) => {
    setBusy(action);
    try {
      const res =
        action === 'deactivate'
          ? await adminAPI.deactivate(admin.adminID)
          : action === 'reactivate'
            ? await adminAPI.reactivate(admin.adminID)
            : action === 'reset'
              ? await adminAPI.resetPassword(admin.adminID)
              : action === 'signout'
                ? await adminAPI.signOut(admin.adminID)
                : await adminAPI.updateEmail(admin.adminID, email.trim());
      toast.success(res.message);
      onChanged();
      onClose();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  };

  const emailChanged = email.trim().toLowerCase() !== admin.email.toLowerCase();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const confirm = confirming ? CONFIRM[confirming] : null;

  return (
    <Dialog open={!!admin} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-w-lg bg-white">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2 text-gray-900">
            {admin.username}
            <AdminBadges admin={admin} />
          </DialogTitle>
          <DialogDescription>
            Added {admin.createdAt ? formatDateTime(admin.createdAt) : 'before tracking started'} · Last sign-in{' '}
            {admin.lastLoginAt ? formatDateTime(admin.lastLoginAt) : 'never'}
          </DialogDescription>
        </DialogHeader>

        {confirm ? (
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-gray-900">{confirm.title}</h3>
              <p className="mt-1 text-sm text-gray-600">{confirm.body(admin.username)}</p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirming(null)} disabled={!!busy}>
                Back
              </Button>
              <Button
                onClick={() => run(confirming!)}
                disabled={!!busy}
                className={confirm.danger ? 'bg-red-600 hover:bg-red-700' : undefined}
              >
                {busy ? 'Working...' : confirm.label}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-1">
              <Label htmlFor="admin-email">Email</Label>
              <div className="flex gap-2">
                <Input
                  id="admin-email"
                  type="email"
                  value={email}
                  maxLength={100}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!!busy}
                />
                <Button
                  variant="outline"
                  onClick={() => run('email')}
                  disabled={!!busy || !emailChanged || !validEmail}
                >
                  {busy === 'email' ? 'Saving...' : 'Save'}
                </Button>
              </div>
              <p className="text-xs text-gray-500">Both the old and new address are told about the change.</p>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <Button
                variant="outline"
                disabled={!!busy || !admin.active}
                onClick={() => setConfirming('reset')}
                title={admin.active ? undefined : 'Reactivate first'}
              >
                Reset Password
              </Button>
              <Button variant="outline" disabled={!!busy} onClick={() => setConfirming('signout')}>
                Sign Out Everywhere
              </Button>
              {admin.active ? (
                <Button
                  variant="outline"
                  disabled={!!busy}
                  onClick={() => setConfirming('deactivate')}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                >
                  Deactivate
                </Button>
              ) : (
                <Button variant="outline" disabled={!!busy} onClick={() => setConfirming('reactivate')}>
                  Reactivate
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
