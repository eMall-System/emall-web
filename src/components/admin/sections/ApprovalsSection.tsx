'use client';

import { useState, useEffect } from 'react';
import { authAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RefreshCw, Store, Building2, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { PendingRetailShop, PendingBranchShop } from '@/lib/authTypes';
import ShopDetailDialog, { PendingEntry } from '../shared/ShopDetailDialog';
import InfoRequestBadge from '../shared/InfoRequestBadge';

export default function ApprovalsSection() {
  const [retailShops, setRetailShops] = useState<PendingRetailShop[]>([]);
  const [branchShops, setBranchShops] = useState<PendingBranchShop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selected, setSelected] = useState<PendingEntry | null>(null);

  const fetchAll = async () => {
    setIsLoading(true);
    try {
      const [retail, branches] = await Promise.all([
        authAPI.getPendingRetailShops(),
        authAPI.getPendingBranchShops(),
      ]);
      setRetailShops(retail);
      setBranchShops(branches);
    } catch (error: any) {
      console.error('[ApprovalsSection] Failed to fetch pending registrations:', error);
      toast.error(error.message || 'Failed to load pending registrations.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const renderTable = (
    title: string,
    icon: React.ReactNode,
    rows: PendingEntry[],
    extraHeader: string,
    extraCell: (entry: PendingEntry) => string
  ) => (
    <div>
      <h2 className="flex items-center gap-2 text-lg font-medium text-gray-900 mb-4">
        {icon}
        {title}
        <span className="text-sm font-normal text-gray-500">({rows.length} pending)</span>
      </h2>
      <Card className="bg-white rounded-lg border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Shop Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="hidden md:table-cell">Phone</TableHead>
              <TableHead className="hidden md:table-cell">{extraHeader}</TableHead>
              <TableHead className="w-24" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-gray-500">
                  Nothing pending.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((entry) => (
                <TableRow
                  key={`${entry.kind}-${entry.shop.id}`}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => setSelected(entry)}
                >
                  <TableCell className="font-medium">
                    <div className="flex flex-wrap items-center gap-2">
                      {entry.shop.shopName}
                      <InfoRequestBadge request={entry.shop.infoRequest} />
                    </div>
                  </TableCell>
                  <TableCell>{entry.shop.email}</TableCell>
                  <TableCell className="hidden md:table-cell">{entry.shop.tellphone || 'N/A'}</TableCell>
                  <TableCell className="hidden md:table-cell">{extraCell(entry) || 'N/A'}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" className="flex items-center text-gray-600">
                      Review
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );

  const retailEntries: PendingEntry[] = retailShops.map((shop) => ({ kind: 'retail', shop }));
  const branchEntries: PendingEntry[] = branchShops.map((shop) => ({ kind: 'branch', shop }));

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Pending Approvals</h1>
        <Button variant="outline" size="sm" onClick={fetchAll} disabled={isLoading} className="flex items-center">
          <RefreshCw className="mr-2 h-4 w-4" />
          {isLoading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm">
          <div className="animate-spin h-8 w-8 border-4 border-gray-400 border-t-transparent rounded-full mx-auto" />
          <p className="mt-2 text-gray-500">Loading pending registrations...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {renderTable(
            'Retail Shops',
            <Store className="h-5 w-5 text-gray-500" />,
            retailEntries,
            'Shop Type',
            (e) => (e.kind === 'retail' ? e.shop.shopType : '')
          )}
          {renderTable(
            'Branch Shops',
            <Building2 className="h-5 w-5 text-gray-500" />,
            branchEntries,
            'Mall',
            (e) => (e.kind === 'branch' ? e.shop.mallName : '')
          )}
        </div>
      )}

      <ShopDetailDialog entry={selected} onClose={() => setSelected(null)} onResolved={fetchAll} />
    </div>
  );
}
