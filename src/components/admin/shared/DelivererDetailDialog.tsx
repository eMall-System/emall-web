'use client';

import { useEffect, useState } from 'react';
import { delivererAPI } from '@/lib/api';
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
import { AlertTriangle, Check, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { ActivityEntry, DelivererApplication, UploadedDocument } from '@/lib/authTypes';
import ActivityList from './ActivityList';
import DocumentViewer from './DocumentViewer';
import ReasonDialog from './ReasonDialog';
import { formatDateTime } from './InfoRequestBadge';
import DelivererStatusBadge from './DelivererStatusBadge';

// Required documents first, in this order; anything else (car images) after.
const DOC_ORDER = ['ID', 'Licence', 'Ownership'];
const DOC_LABELS: Record<string, string> = {
  ID: 'ID document',
  Licence: "Driver's licence",
  Ownership: 'Proof of vehicle ownership',
};

const docRank = (type: string) => {
  const i = DOC_ORDER.indexOf(type);
  return i === -1 ? DOC_ORDER.length : i;
};

interface DelivererDetailDialogProps {
  deliverer: DelivererApplication | null;
  onClose: () => void;
  /** Called after approve/reject so the list can refresh. */
  onResolved: () => void;
}

export default function DelivererDetailDialog({ deliverer, onClose, onResolved }: DelivererDetailDialogProps) {
  const [docs, setDocs] = useState<UploadedDocument[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [history, setHistory] = useState<ActivityEntry[]>([]);
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    if (!deliverer) return;
    let cancelled = false;
    setDocs([]);
    setDocsError(null);
    setDocsLoading(true);
    setHistory([]);
    // History is secondary: if it fails to load, the section just stays empty.
    delivererAPI
      .getHistory(deliverer.deliverID)
      .then((h) => !cancelled && setHistory(h))
      .catch(() => {});
    delivererAPI
      .getDocuments(deliverer.deliverID)
      .then((d) => !cancelled && setDocs([...d].sort((a, b) => docRank(a.docType) - docRank(b.docType))))
      .catch((e: Error) => !cancelled && setDocsError(e.message))
      .finally(() => !cancelled && setDocsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [deliverer]);

  if (!deliverer) return null;
  const d = deliverer;
  const isPending = d.status === 'pending';
  const canDecide = isPending && d.accountActive;

  const run = async (action: 'approve' | 'reject', reason?: string) => {
    setBusy(action);
    try {
      const response =
        action === 'approve' ? await delivererAPI.approve(d.deliverID) : await delivererAPI.reject(d.deliverID, reason!);

      if (response.statusCode !== 200) {
        toast.error(response.message || 'Action failed.');
        return;
      }

      toast.success(response.message);
      setRejecting(false);
      onResolved();
      onClose();
    } catch (error: any) {
      console.error(`[DelivererDetailDialog] ${action} error:`, error);
      toast.error(error.message || 'Action failed.');
    } finally {
      setBusy(null);
    }
  };

  const fields: { label: string; value: string }[] = [
    { label: 'Email', value: d.email },
    { label: 'Phone', value: d.phone || 'N/A' },
    { label: 'Vehicle', value: [d.vehicle, d.model].filter(Boolean).join(' ') || 'N/A' },
    { label: 'Registration', value: d.carRegistration || 'N/A' },
    {
      label: 'Driving experience',
      value: d.yearsOfExperience == null ? 'N/A' : `${d.yearsOfExperience} year${d.yearsOfExperience === 1 ? '' : 's'}`,
    },
    { label: 'Signed up', value: formatDateTime(d.accountCreated) },
  ];

  return (
    <>
      <Dialog open={!rejecting} onOpenChange={(open) => !open && !busy && onClose()}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2 text-gray-900">
              <Truck className="h-5 w-5 text-gray-500" />
              {d.fullNames}
              <DelivererStatusBadge status={d.status} />
              {!d.accountActive && <Badge variant="outline" className="text-gray-500">Account deactivated</Badge>}
            </DialogTitle>
            <DialogDescription>
              {isPending
                ? 'Check the documents match the applicant and their vehicle before deciding.'
                : 'This application has already been decided.'}
            </DialogDescription>
          </DialogHeader>

          {isPending && d.missingDocs.length > 0 && (
            <p className="flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Missing: {d.missingDocs.map((t) => DOC_LABELS[t] ?? t).join(', ')}. You can approve once the applicant has
                uploaded {d.missingDocs.length > 1 ? 'them' : 'it'} in the app.
              </span>
            </p>
          )}

          <dl className="divide-y text-sm">
            {fields.map((f) => (
              <div key={f.label} className="flex justify-between gap-4 py-2">
                <dt className="text-gray-500">{f.label}</dt>
                <dd className="text-gray-900 font-medium text-right break-all">{f.value}</dd>
              </div>
            ))}
          </dl>

          <div className="space-y-3">
            <h3 className="text-sm font-medium text-gray-900">Documents</h3>
            {docsLoading ? (
              <div className="py-8 text-center text-sm text-gray-500">
                <div className="animate-spin h-6 w-6 border-4 border-gray-400 border-t-transparent rounded-full mx-auto mb-2" />
                Loading documents...
              </div>
            ) : docsError ? (
              <p className="text-sm text-red-600">{docsError}</p>
            ) : docs.length === 0 ? (
              <p className="text-sm text-gray-500">No documents have been uploaded.</p>
            ) : (
              docs.map((doc) => (
                <DocumentViewer key={doc.docId} doc={{ ...doc, docType: DOC_LABELS[doc.docType] ?? doc.docType }} />
              ))
            )}
          </div>

          {history.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-900">History</h3>
              <ActivityList entries={history} hideTarget />
            </div>
          )}

          {isPending && (
            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                variant="outline"
                disabled={!!busy || !canDecide}
                onClick={() => setRejecting(true)}
                className="flex items-center text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
              >
                <X className="mr-2 h-4 w-4" />
                Reject
              </Button>
              <Button
                disabled={!!busy || !canDecide || d.missingDocs.length > 0}
                onClick={() => run('approve')}
                className="flex items-center bg-green-600 hover:bg-green-700"
              >
                <Check className="mr-2 h-4 w-4" />
                {busy === 'approve' ? 'Approving...' : 'Approve'}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <ReasonDialog
        open={rejecting}
        title="Reject application?"
        description={`Reject ${d.fullNames}'s application? This is final: they won't be able to apply again. They'll be emailed the reason below.`}
        label="Reason"
        placeholder="e.g. The licence has expired."
        confirmLabel="Reject"
        confirmClassName="bg-red-600 hover:bg-red-700"
        required
        busy={busy === 'reject'}
        onConfirm={(text) => run('reject', text)}
        onCancel={() => setRejecting(false)}
      />
    </>
  );
}
