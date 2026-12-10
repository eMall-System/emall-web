import { Badge } from '@/components/ui/badge';
import { DelivererStatus } from '@/lib/authTypes';

const STYLES: Record<DelivererStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-100 text-amber-800 hover:bg-amber-100' },
  approved: { label: 'Approved', className: 'bg-green-100 text-green-800 hover:bg-green-100' },
  rejected: { label: 'Rejected', className: 'bg-red-100 text-red-800 hover:bg-red-100' },
};

export default function DelivererStatusBadge({ status }: { status: DelivererStatus }) {
  const s = STYLES[status];
  return <Badge className={s.className}>{s.label}</Badge>;
}
