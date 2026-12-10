'use client';

import { useEffect, useState } from 'react';
import { authAPI } from '@/lib/api';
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
import { Check, X, MessageSquare, Store, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { PendingRetailShop, PendingBranchShop, UploadedDocument, RegistrationField, ActivityEntry } from '@/lib/authTypes';
import ActivityList from './ActivityList';
import DocumentViewer from './DocumentViewer';
import ReasonDialog from './ReasonDialog';
import RequestInfoDialog from './RequestInfoDialog';
import InfoRequestBadge, { formatDateTime } from './InfoRequestBadge';

export type PendingEntry =
  | { kind: 'retail'; shop: PendingRetailShop }
  | { kind: 'branch'; shop: PendingBranchShop };

type Action = 'approve' | 'reject' | 'info';

interface ShopDetailDialogProps {
  entry: PendingEntry | null;
  onClose: () => void;
  /** Called after approve/reject/request-info so the list can refresh. */
  onResolved: () => void;
}

export default function ShopDetailDialog({ entry, onClose, onResolved }: ShopDetailDialogProps) {
  const [docs, setDocs] = useState<UploadedDocument[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [history, setHistory] = useState<ActivityEntry[]>([]);
  const [busy, setBusy] = useState<Action | null>(null);
  const [textDialog, setTextDialog] = useState<'reject' | 'info' | null>(null);

  useEffect(() => {
    if (!entry) return;
    let cancelled = false;
    setDocs([]);
    setDocsError(null);
    setDocsLoading(true);
    setHistory([]);
    // History is secondary: if it fails to load, the section just stays empty.
    authAPI
      .getRegistrationHistory(entry.kind, entry.shop.id)
      .then((h) => !cancelled && setHistory(h))
      .catch(() => {});
    authAPI
      .getShopRegistrationDocs(entry.kind, entry.shop.id)
      .then((d) => !cancelled && setDocs(d))
      .catch((e: Error) => !cancelled && setDocsError(e.message))
      .finally(() => !cancelled && setDocsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [entry]);

  if (!entry) return null;
  const { kind, shop } = entry;

  const run = async (action: Action, text?: string, fields?: RegistrationField[]) => {
    setBusy(action);
    try {
      const response =
        action === 'approve'
          ? kind === 'retail'
            ? await authAPI.approveRetailShop(shop.id)
            : await authAPI.approveBranch(shop.id)
          : action === 'reject'
            ? kind === 'retail'
              ? await authAPI.rejectRetailShop(shop.id, text || undefined)
              : await authAPI.rejectBranch(shop.id, text || undefined)
            : await authAPI.requestMoreInfo(kind, shop.id, text!, fields!);

      if (response.statusCode !== 200) {
        toast.error(response.message || 'Action failed.');
        return;
      }

      if (action === 'info') {
        toast.success(`Update link emailed to ${shop.email}. The registration stays pending.`);
        setTextDialog(null);
        onResolved(); // refresh the "Waiting for applicant" badge
        onClose();
        return;
      }

      toast.success(
        action === 'approve'
          ? `${shop.shopName} approved. Login credentials have been emailed to them.`
          : `${shop.shopName} rejected. They've been notified by email.`
      );
      setTextDialog(null);
      onResolved();
      onClose();
    } catch (error: any) {
      console.error(`[ShopDetailDialog] ${action} error:`, error);
      toast.error(error.message || 'Action failed.');
    } finally {
      setBusy(null);
    }
  };

  const fields: { label: string; value: string }[] =
    kind === 'retail'
      ? [
          { label: 'Username', value: shop.username },
          { label: 'Email', value: shop.email },
          { label: 'Phone', value: shop.tellphone || 'N/A' },
          { label: 'Shop type', value: shop.shopType || 'N/A' },
          { label: 'Has branches', value: shop.hasBranches ? 'Yes' : 'No' },
        ]
      : [
          { label: 'Username', value: shop.username },
          { label: 'Email', value: shop.email },
          { label: 'Phone', value: shop.tellphone || 'N/A' },
          { label: 'Retail shop', value: shop.retailShopName || (shop.retailShopId ? `#${shop.retailShopId}` : 'N/A') },
          { label: 'Mall', value: shop.mallName || 'N/A' },
        ];

  return (
    <>
      <Dialog open={!textDialog} onOpenChange={(open) => !open && !busy && onClose()}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-gray-900">
              {kind === 'retail' ? <Store className="h-5 w-5 text-gray-500" /> : <Building2 className="h-5 w-5 text-gray-500" />}
              {shop.shopName}
              <Badge variant="outline" className="ml-1">{kind === 'retail' ? 'Retail Shop' : 'Branch Shop'}</Badge>
              <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">{shop.regStatus}</Badge>
              <InfoRequestBadge request={shop.infoRequest} />
            </DialogTitle>
            <DialogDescription>Review the registration details and uploaded document before deciding.</DialogDescription>
          </DialogHeader>

          {shop.infoRequest && (
            <p
              className={`rounded-md px-3 py-2 text-sm ${
                shop.infoRequest.status === 'updated' ? 'bg-green-50 text-green-800' : 'bg-gray-50 text-gray-700'
              }`}
            >
              More information was requested on {formatDateTime(shop.infoRequest.requestedAt)}.{' '}
              {shop.infoRequest.status === 'updated'
                ? `The applicant updated their registration on ${formatDateTime(shop.infoRequest.updatedAt)}. The details and document below are the updated ones.`
                : shop.infoRequest.status === 'awaiting'
                  ? "The applicant hasn't responded yet."
                  : 'The link expired without a response. You can send a new request.'}
            </p>
          )}

          <div className="grid gap-6 sm:grid-cols-[160px_1fr]">
            {shop.imageBase64 ? (
              <img
                src={`data:image/png;base64,${shop.imageBase64}`}
                alt={shop.shopName}
                className="h-40 w-40 rounded-lg object-cover border"
              />
            ) : (
              <div className="h-40 w-40 rounded-lg border bg-gray-100 flex items-center justify-center text-gray-400 text-sm">
                No image
              </div>
            )}
            <dl className="divide-y text-sm">
              {fields.map((f) => (
                <div key={f.label} className="flex justify-between gap-4 py-2">
                  <dt className="text-gray-500">{f.label}</dt>
                  <dd className="text-gray-900 font-medium text-right break-all">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-medium text-gray-900">
              {kind === 'retail' ? 'CIPC document' : 'Lease agreement'}
            </h3>
            {docsLoading ? (
              <div className="py-8 text-center text-sm text-gray-500">
                <div className="animate-spin h-6 w-6 border-4 border-gray-400 border-t-transparent rounded-full mx-auto mb-2" />
                Loading document...
              </div>
            ) : docsError ? (
              <p className="text-sm text-red-600">{docsError}</p>
            ) : docs.length === 0 ? (
              <p className="text-sm text-gray-500">No document was uploaded with this registration.</p>
            ) : (
              docs.map((d) => <DocumentViewer key={d.docId} doc={d} />)
            )}
          </div>

          {history.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-900">History</h3>
              <ActivityList entries={history} hideTarget />
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              disabled={!!busy}
              onClick={() => setTextDialog('info')}
              className="flex items-center"
            >
              <MessageSquare className="mr-2 h-4 w-4" />
              Request More Info
            </Button>
            <Button
              variant="outline"
              disabled={!!busy}
              onClick={() => setTextDialog('reject')}
              className="flex items-center text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
            >
              <X className="mr-2 h-4 w-4" />
              Reject
            </Button>
            <Button
              disabled={!!busy}
              onClick={() => run('approve')}
              className="flex items-center bg-green-600 hover:bg-green-700"
            >
              <Check className="mr-2 h-4 w-4" />
              {busy === 'approve' ? 'Approving...' : 'Approve'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReasonDialog
        open={textDialog === 'reject'}
        title="Reject registration?"
        description={`Reject ${shop.shopName}'s registration? They'll be emailed the reason below.`}
        label="Reason"
        placeholder="e.g. The CIPC document doesn't match the shop name."
        confirmLabel="Reject"
        confirmClassName="bg-red-600 hover:bg-red-700"
        busy={busy === 'reject'}
        onConfirm={(text) => run('reject', text)}
        onCancel={() => setTextDialog(null)}
      />

      <RequestInfoDialog
        open={textDialog === 'info'}
        kind={kind}
        shopName={shop.shopName}
        email={shop.email}
        busy={busy === 'info'}
        onConfirm={(text, fields) => run('info', text, fields)}
        onCancel={() => setTextDialog(null)}
      />
    </>
  );
}
