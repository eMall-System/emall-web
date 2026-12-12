import { ActivityEntry } from '@/lib/authTypes';
import { formatDateTime } from './InfoRequestBadge';

const VERBS: Record<ActivityEntry['action'], string> = {
  Approved: 'approved',
  Rejected: 'rejected',
  RequestedInfo: 'requested more information from',
  AdminAdded: 'added admin',
  AdminDeactivated: 'deactivated admin',
  AdminReactivated: 'reactivated admin',
  AdminPasswordReset: 'reset the password of admin',
  AdminSignedOut: 'signed out admin',
  AdminEmailChanged: 'changed the email of admin',
  UserDeactivated: 'deactivated the account of',
  UserReactivated: 'reactivated the account of',
};

const DOT: Record<ActivityEntry['action'], string> = {
  Approved: 'bg-green-500',
  Rejected: 'bg-red-500',
  RequestedInfo: 'bg-blue-500',
  AdminAdded: 'bg-gray-400',
  AdminDeactivated: 'bg-red-400',
  AdminReactivated: 'bg-green-400',
  AdminPasswordReset: 'bg-amber-400',
  AdminSignedOut: 'bg-amber-400',
  AdminEmailChanged: 'bg-gray-400',
  UserDeactivated: 'bg-red-400',
  UserReactivated: 'bg-green-400',
};

const TARGET_LABELS: Record<Exclude<ActivityEntry['targetType'], 'Admin'>, string> = {
  RetailShop: 'retail shop',
  BranchShop: 'branch',
  Deliverer: 'deliverer',
  Customer: 'customer',
  Packager: 'packager',
};

interface ActivityListProps {
  entries: ActivityEntry[];
  /** Leave out the target's name, e.g. inside a shop's own dialog where it's obvious. */
  hideTarget?: boolean;
  emptyText?: string;
}

// "admin approved Shop X" lines, with the reason / message / change underneath.
export default function ActivityList({ entries, hideTarget = false, emptyText = 'Nothing yet.' }: ActivityListProps) {
  if (entries.length === 0) return <p className="text-sm text-gray-500">{emptyText}</p>;

  return (
    <ol className="space-y-3">
      {entries.map((e) => (
        <li key={e.id} className="flex gap-3 text-sm">
          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[e.action] ?? 'bg-gray-400'}`} />
          <div className="min-w-0">
            <p className="text-gray-900">
              <span className="font-medium">{e.adminUsername || 'Unknown admin'}</span> {VERBS[e.action] ?? e.action}
              {!hideTarget && (
                <>
                  {' '}
                  <span className="font-medium">{e.targetName}</span>
                  {e.targetType !== 'Admin' && (
                    <span className="text-gray-500"> ({TARGET_LABELS[e.targetType]})</span>
                  )}
                </>
              )}
              <span className="text-gray-400"> · {formatDateTime(e.createdAt)}</span>
            </p>
            {e.details && <p className="mt-0.5 whitespace-pre-line break-words text-gray-600">{e.details}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
