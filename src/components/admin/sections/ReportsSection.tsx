'use client';

import { useCallback, useEffect, useState } from 'react';
import { reportsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RefreshCw } from 'lucide-react';
import { AdminReport, ReportPeriod, SalesRanking } from '@/lib/authTypes';
import SalesChart, { bucketLabel, formatRand } from '../shared/SalesChart';

const PERIODS: { id: ReportPeriod; label: string }[] = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: '12m', label: '12 months' },
];

const BUCKET_NAME = { day: 'day', week: 'week', month: 'month' } as const;

function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
      {note && <p className="mt-0.5 text-xs text-gray-500">{note}</p>}
    </div>
  );
}

function RankingTable({ title, rows, showMall }: { title: string; rows: SalesRanking[]; showMall?: boolean }) {
  return (
    <Card className="bg-white shadow-sm">
      <h3 className="px-4 pt-4 text-sm font-medium text-gray-900">{title}</h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8">#</TableHead>
            <TableHead>Name</TableHead>
            <TableHead className="text-right">Orders</TableHead>
            <TableHead className="text-right">Paid sales</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-center text-gray-500">
                No paid orders in this period.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((r, i) => (
              <TableRow key={r.id}>
                <TableCell className="text-gray-500">{i + 1}</TableCell>
                <TableCell>
                  <div className="font-medium text-gray-900">{r.name || 'Unknown'}</div>
                  {showMall && r.mallName && <div className="text-xs text-gray-500">{r.mallName}</div>}
                </TableCell>
                <TableCell className="text-right tabular-nums">{r.orders}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRand(r.value)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Card>
  );
}

export default function ReportsSection() {
  const [period, setPeriod] = useState<ReportPeriod>('30d');
  const [report, setReport] = useState<AdminReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showTable, setShowTable] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setReport(await reportsAPI.getSummary(period));
    } catch (e: any) {
      console.error('[ReportsSection] Failed to load reports:', e);
      setError(e.message || 'Failed to load reports.');
    } finally {
      setIsLoading(false);
    }
  }, [period]);

  useEffect(() => {
    load();
  }, [load]);

  const r = report;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border bg-white p-1 shadow-sm">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  period === p.id ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={isLoading} aria-label="Refresh reports">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {error && !r ? (
        <Card className="bg-white p-6 text-center text-sm text-red-600">{error}</Card>
      ) : !r ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm">
          <div className="animate-spin h-8 w-8 border-4 border-gray-400 border-t-transparent rounded-full mx-auto" />
          <p className="mt-2 text-gray-500">Loading reports...</p>
        </div>
      ) : (
        <div className={`space-y-8 ${isLoading ? 'opacity-60' : ''}`}>
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-medium text-gray-900">Sales</h2>
              <p className="text-sm text-gray-500">Orders paid through PayFast, by the date they were paid.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Figure label="Paid sales" value={formatRand(r.sales.paidValue)} />
              <Figure label="Paid orders" value={r.sales.paidOrders.toLocaleString('en-ZA')} />
              <Figure label="Average order" value={formatRand(r.sales.averageOrderValue)} />
            </div>
            <Card className="bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-medium text-gray-900">Paid sales per {BUCKET_NAME[r.bucket]}</h3>
                <button type="button" onClick={() => setShowTable((s) => !s)} className="text-sm text-gray-600 underline-offset-2 hover:underline">
                  {showTable ? 'Show chart' : 'Show as table'}
                </button>
              </div>
              {showTable ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{r.bucket === 'day' ? 'Day' : r.bucket === 'week' ? 'Week' : 'Month'}</TableHead>
                      <TableHead className="text-right">Paid orders</TableHead>
                      <TableHead className="text-right">Paid sales</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {r.sales.series.map((p) => (
                      <TableRow key={p.start}>
                        <TableCell>{bucketLabel(p.start, r.bucket, true)}</TableCell>
                        <TableCell className="text-right tabular-nums">{p.orders}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatRand(p.value)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <SalesChart series={r.sales.series} bucket={r.bucket} />
              )}
            </Card>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <RankingTable title="Top malls by paid sales" rows={r.topMalls} />
            <RankingTable title="Top shops by paid sales" rows={r.topShops} showMall />
          </section>

          <section className="grid gap-6 lg:grid-cols-[1fr_2fr]">
            <div className="space-y-3">
              <div>
                <h2 className="text-lg font-medium text-gray-900">Unpaid orders</h2>
                <p className="text-sm text-gray-500">Started in this period but never paid.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Figure label="Orders" value={r.unpaid.orders.toLocaleString('en-ZA')} />
                <Figure label="Value" value={formatRand(r.unpaid.value)} />
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <h2 className="text-lg font-medium text-gray-900">Growth</h2>
                <p className="text-sm text-gray-500">Approvals count from 9 Dec 2026, when decision history started.</p>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <Figure label="New customers" value={r.growth.newCustomers.toLocaleString('en-ZA')} />
                <Figure label="Retail shops approved" value={r.growth.approvedRetailShops.toLocaleString('en-ZA')} />
                <Figure label="Branches approved" value={r.growth.approvedBranchShops.toLocaleString('en-ZA')} />
                <Figure label="Deliverers approved" value={r.growth.approvedDeliverers.toLocaleString('en-ZA')} />
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
