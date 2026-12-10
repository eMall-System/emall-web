import { Badge } from '@/components/ui/badge';
import { InfoRequest } from '@/lib/authTypes';

const STYLES: Record<InfoRequest['status'], { label: string; className: string }> = {
  awaiting: { label: 'Waiting for applicant', className: 'bg-blue-100 text-blue-800 hover:bg-blue-100' },
  updated: { label: 'Updated by applicant', className: 'bg-green-100 text-green-800 hover:bg-green-100' },
  expired: { label: 'Update link expired', className: 'bg-gray-200 text-gray-700 hover:bg-gray-200' },
};

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  // The API returns UTC without a "Z"; add it so the browser converts to local time.
  const date = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  return date.toLocaleString('en-ZA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

// Where a pending registration stands after Request More Info.
export default function InfoRequestBadge({ request }: { request: InfoRequest | null }) {
  if (!request) return null;
  const { label, className } = STYLES[request.status];
  return <Badge className={`whitespace-nowrap ${className}`}>{label}</Badge>;
}
