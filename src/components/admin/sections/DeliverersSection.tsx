'use client';

import { useCallback, useEffect, useState } from 'react';
import { delivererAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertTriangle, ChevronRight, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { DelivererApplication, DelivererFilter } from '@/lib/authTypes';
import DelivererDetailDialog from '../shared/DelivererDetailDialog';
import DelivererStatusBadge from '../shared/DelivererStatusBadge';
import { formatDateTime } from '../shared/InfoRequestBadge';

const FILTERS: { id: DelivererFilter; label: string }[] = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' },
];

export default function DeliverersSection() {
  const [filter, setFilter] = useState<DelivererFilter>('pending');
  const [rows, setRows] = useState<DelivererApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selected, setSelected] = useState<DelivererApplication | null>(null);

  const fetchRows = useCallback(async () => {
    setIsLoading(true);
    try {
      setRows(await delivererAPI.getApplications(filter));
    } catch (error: any) {
      console.error('[DeliverersSection] Failed to fetch applications:', error);
      toast.error(error.message || 'Failed to load deliverer applications.');
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  const emptyText =
    filter === 'pending' ? 'No applications are waiting for a decision.' : filter === 'all' ? 'No applications yet.' : `No ${filter} deliverers.`;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Deliverers</h1>
        <Button variant="outline" size="sm" onClick={fetchRows} disabled={isLoading} className="flex items-center">
          <RefreshCw className="mr-2 h-4 w-4" />
          {isLoading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <div className="inline-flex rounded-lg border bg-white p-1 shadow-sm">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === f.id ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm">
          <div className="animate-spin h-8 w-8 border-4 border-gray-400 border-t-transparent rounded-full mx-auto" />
          <p className="mt-2 text-gray-500">Loading applications...</p>
        </div>
      ) : (
        <Card className="bg-white rounded-lg border shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Phone</TableHead>
                <TableHead className="hidden md:table-cell">Vehicle</TableHead>
                <TableHead className="hidden lg:table-cell">Signed up</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-gray-500">
                    {emptyText}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((d) => (
                  <TableRow key={d.deliverID} className="hover:bg-gray-50 cursor-pointer" onClick={() => setSelected(d)}>
                    <TableCell>
                      <div className="font-medium text-gray-900">{d.fullNames}</div>
                      <div className="text-xs text-gray-500">{d.email}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{d.phone || 'N/A'}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      {[d.vehicle, d.model].filter(Boolean).join(' ') || 'N/A'}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{formatDateTime(d.accountCreated)}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        <DelivererStatusBadge status={d.status} />
                        {d.status === 'pending' && d.missingDocs.length > 0 && (
                          <span className="flex items-center gap-1 text-xs text-amber-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {d.missingDocs.length} doc{d.missingDocs.length > 1 ? 's' : ''} missing
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" className="flex items-center text-gray-600">
                        {d.status === 'pending' ? 'Review' : 'View'}
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      <DelivererDetailDialog deliverer={selected} onClose={() => setSelected(null)} onResolved={fetchRows} />
    </div>
  );
}
