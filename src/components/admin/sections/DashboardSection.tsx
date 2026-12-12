'use client';

import { useCallback, useEffect, useState } from 'react';
import { adminAPI, overviewAPI } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChevronRight, ClipboardCheck, RefreshCw, Truck } from 'lucide-react';
import { ActivityEntry, AdminOverview } from '@/lib/authTypes';
import ActivityList from '../shared/ActivityList';
import { formatDateTime } from '../shared/InfoRequestBadge';

// The tabs the dashboard links to (a subset of AdminDashboard's TabType).
type LinkedTab = 'approvals' | 'deliverers' | 'shops' | 'users' | 'admins';

interface DashboardSectionProps {
  onNavigate: (tab: LinkedTab) => void;
}

function Stat({ label, value, note, onClick }: { label: string; value: number; note?: string; onClick?: () => void }) {
  const body = (
    <>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-gray-900">{value.toLocaleString('en-ZA')}</p>
      {note && <p className="mt-0.5 text-xs text-gray-500">{note}</p>}
    </>
  );
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border bg-white p-4 text-left shadow-sm transition-colors hover:bg-gray-50"
    >
      {body}
    </button>
  ) : (
    <div className="rounded-lg border bg-white p-4 shadow-sm">{body}</div>
  );
}

function AttentionCard({
  icon,
  title,
  count,
  note,
  action,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  count: number;
  note: string;
  action: string;
  onClick: () => void;
}) {
  const urgent = count > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-4 rounded-lg border p-4 text-left shadow-sm transition-colors ${
        urgent ? 'border-amber-200 bg-amber-50 hover:bg-amber-100' : 'bg-white hover:bg-gray-50'
      }`}
    >
      <span className={`rounded-full p-2 ${urgent ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500'}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-gray-600">{title}</span>
        <span className="block text-2xl font-semibold text-gray-900">{count}</span>
        <span className="block text-xs text-gray-500">{note}</span>
      </span>
      <span className="flex items-center text-sm text-gray-600">
        {action}
        <ChevronRight className="h-4 w-4" />
      </span>
    </button>
  );
}

export default function DashboardSection({ onNavigate }: DashboardSectionProps) {
  const { user } = useAuth();
  const isSuperAdmin = !!user?.isSuperAdmin;
  const [data, setData] = useState<AdminOverview | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setData(await overviewAPI.getSummary());
    } catch (e: any) {
      console.error('[DashboardSection] Failed to load overview:', e);
      setError(e.message || 'Failed to load the dashboard.');
    } finally {
      setIsLoading(false);
    }
    // Recent activity is secondary (and super admin only): a failure just leaves the box empty.
    if (isSuperAdmin) {
      adminAPI
        .getActivity(0, 5)
        .then(setActivity)
        .catch(() => {});
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const pendingShops = data ? data.pendingRetailShops + data.pendingBranchShops : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          {data && <p className="text-sm text-gray-500">Updated {formatDateTime(data.generatedAt)}</p>}
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={isLoading} className="flex items-center">
          <RefreshCw className="mr-2 h-4 w-4" />
          {isLoading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {error && !data ? (
        <Card className="bg-white p-6 text-center text-sm text-red-600">{error}</Card>
      ) : !data ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm">
          <div className="animate-spin h-8 w-8 border-4 border-gray-400 border-t-transparent rounded-full mx-auto" />
          <p className="mt-2 text-gray-500">Loading dashboard...</p>
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-medium text-gray-900">Needs attention</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <AttentionCard
                icon={<ClipboardCheck className="h-5 w-5" />}
                title="Shop registrations to review"
                count={pendingShops}
                note={
                  pendingShops === 0
                    ? 'Nothing waiting.'
                    : `${data.pendingRetailShops} retail, ${data.pendingBranchShops} branch` +
                      (data.awaitingApplicant > 0 ? ` · ${data.awaitingApplicant} waiting on the applicant` : '')
                }
                action="Approvals"
                onClick={() => onNavigate('approvals')}
              />
              <AttentionCard
                icon={<Truck className="h-5 w-5" />}
                title="Deliverer applications to review"
                count={data.pendingDeliverers}
                note={
                  data.pendingDeliverers === 0
                    ? 'Nothing waiting.'
                    : data.pendingDeliverersMissingDocs > 0
                      ? `${data.pendingDeliverersMissingDocs} with missing documents`
                      : 'All documents uploaded.'
                }
                action="Deliverers"
                onClick={() => onNavigate('deliverers')}
              />
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium text-gray-900">Platform</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
              <Stat label="Malls" value={data.malls} onClick={() => onNavigate('shops')} />
              <Stat label="Retail shops" value={data.retailShops} onClick={() => onNavigate('shops')} />
              <Stat label="Branches" value={data.branchShops} onClick={() => onNavigate('shops')} />
              <Stat
                label="Customers"
                value={data.customers}
                note={`+${data.newCustomersLast7Days} in the last 7 days`}
                onClick={() => onNavigate('users')}
              />
              <Stat
                label="Deliverers"
                value={data.deliverers}
                note={`${data.deliverersAvailable} available now`}
                onClick={() => onNavigate('users')}
              />
              <Stat label="Packagers" value={data.packagers} onClick={() => onNavigate('users')} />
            </div>
          </section>

          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-medium text-gray-900">Orders</h2>
              <p className="text-sm text-gray-500">Paid orders only. Unpaid ones are under Reports.</p>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <Stat label="Paid today" value={data.ordersToday} />
              <Stat label="Paid in the last 7 days" value={data.ordersLast7Days} />
              <Stat label="Being packed" value={data.ordersBeingPacked} />
              <Stat label="Waiting for collection" value={data.ordersAwaitingCollection} />
            </div>
          </section>

          {isSuperAdmin && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium text-gray-900">Recent activity</h2>
                <Button variant="ghost" size="sm" className="flex items-center text-gray-600" onClick={() => onNavigate('admins')}>
                  See all
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              <Card className="bg-white p-4 shadow-sm">
                <ActivityList entries={activity} emptyText="No admin activity yet." />
              </Card>
            </section>
          )}
        </>
      )}
    </div>
  );
}
