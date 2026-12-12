'use client';

import { useCallback, useEffect, useState } from 'react';
import { userAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronRight, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { UserListItem, UserStatusFilter, UserTypeFilter } from '@/lib/authTypes';
import UserDetailDialog, { UserStatusBadge } from '../shared/UserDetailDialog';
import { formatDateTime } from '../shared/InfoRequestBadge';

const PAGE_SIZE = 50;

const TYPES: { id: UserTypeFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'customer', label: 'Customers' },
  { id: 'deliverer', label: 'Deliverers' },
  { id: 'packager', label: 'Packagers' },
];

const STATUSES: { id: UserStatusFilter; label: string }[] = [
  { id: 'all', label: 'Any status' },
  { id: 'active', label: 'Active' },
  { id: 'deactivated', label: 'Deactivated' },
];

export default function UsersSection() {
  const [type, setType] = useState<UserTypeFilter>('all');
  const [status, setStatus] = useState<UserStatusFilter>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<UserListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selected, setSelected] = useState<UserListItem | null>(null);

  // Search once typing pauses, not on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchFirstPage = useCallback(async () => {
    setIsLoading(true);
    try {
      const page = await userAPI.getUsers(type, status, search, 0, PAGE_SIZE);
      setRows(page.items);
      setTotal(page.total);
    } catch (error: any) {
      console.error('[UsersSection] Failed to fetch users:', error);
      toast.error(error.message || 'Failed to load users.');
    } finally {
      setIsLoading(false);
    }
  }, [type, status, search]);

  useEffect(() => {
    fetchFirstPage();
  }, [fetchFirstPage]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const page = await userAPI.getUsers(type, status, search, rows.length, PAGE_SIZE);
      setRows((prev) => [...prev, ...page.items]);
      setTotal(page.total);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load more users.');
    } finally {
      setLoadingMore(false);
    }
  };

  const typeDetail = (u: UserListItem) =>
    u.type === 'Packager'
      ? u.branchName || ''
      : u.type === 'Deliverer'
        ? { 'not-submitted': 'Not applied', pending: 'Pending', approved: 'Approved', rejected: 'Rejected' }[u.delivererStatus ?? 'not-submitted']
        : '';

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Users</h1>
        <Button variant="outline" size="sm" onClick={fetchFirstPage} disabled={isLoading} className="flex items-center">
          <RefreshCw className="mr-2 h-4 w-4" />
          {isLoading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="inline-flex w-fit rounded-lg border bg-white p-1 shadow-sm">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                type === t.id ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1 md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email or phone"
              className="pl-9 bg-white"
              aria-label="Search users"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as UserStatusFilter)}
            className="rounded-md border border-input bg-white px-3 text-sm text-gray-700"
            aria-label="Filter by status"
          >
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm">
          <div className="animate-spin h-8 w-8 border-4 border-gray-400 border-t-transparent rounded-full mx-auto" />
          <p className="mt-2 text-gray-500">Loading users...</p>
        </div>
      ) : (
        <Card className="bg-white rounded-lg border shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Phone</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="hidden lg:table-cell">Signed up</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-gray-500">
                    {search ? `No users match "${search}".` : 'No users found.'}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((u) => (
                  <TableRow key={u.userID} className="hover:bg-gray-50 cursor-pointer" onClick={() => setSelected(u)}>
                    <TableCell>
                      <div className="font-medium text-gray-900">{u.fullNames}</div>
                      <div className="text-xs text-gray-500 break-all">{u.email}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{u.phone || 'N/A'}</TableCell>
                    <TableCell>
                      <div className="text-gray-900">{u.type}</div>
                      {typeDetail(u) && <div className="text-xs text-gray-500">{typeDetail(u)}</div>}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{formatDateTime(u.accountCreated)}</TableCell>
                    <TableCell>
                      <UserStatusBadge active={u.active} />
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" className="flex items-center text-gray-600">
                        View
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-gray-500">
            <span>
              Showing {rows.length} of {total}
            </span>
            {rows.length < total && (
              <Button variant="outline" size="sm" disabled={loadingMore} onClick={loadMore}>
                {loadingMore ? 'Loading...' : 'Load more'}
              </Button>
            )}
          </div>
        </Card>
      )}

      <UserDetailDialog user={selected} onClose={() => setSelected(null)} onChanged={fetchFirstPage} />
    </div>
  );
}
