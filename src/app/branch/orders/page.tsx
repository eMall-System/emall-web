"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClipboardList, Loader2, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, PageHeader } from "@/components/AppShell";
import { OrderLines, OrderTable, PackagingBadge, PaidBadge, matchesOrder } from "@/components/orders";
import { useRoleSession } from "@/components/RoleGuard";
import { cn } from "@/lib/utils";
import { orderAPI, shopAPI } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";
import type { Order } from "@/lib/types";

const FILTERS = [
  { key: "all", label: "All active", status: null },
  { key: "new", label: "New", status: "Not Started" },
  { key: "packing", label: "Being packed", status: "Started" },
  { key: "ready", label: "Ready for collection", status: "Packaging Complete" },
] as const;

function BranchOrdersInner() {
  const { profile } = useRoleSession("Branch Shop");
  const router = useRouter();
  const params = useSearchParams();
  const filter = FILTERS.find((f) => f.key === params.get("filter")) ?? FILTERS[0];

  const { data, loading, error, reload } = useLoad(() => orderAPI.getShopOrders(profile.shopId), [profile.shopId], 30_000);
  // Packager names for "who is packing". Optional: the page still works if this fails.
  const packagers = useLoad(() => shopAPI.getPackagers(profile.shopId).catch(() => []), [profile.shopId]);
  const packer = (o: Order) => {
    if (o.pacID == null) return null;
    return packagers.data?.find((p) => p.roleID === o.pacID)?.user?.uFullnames ?? `Packager #${o.pacID}`;
  };
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Order | null>(null);

  const all = useMemo(() => data ?? [], [data]);
  const orders = useMemo(
    () =>
      all
        .filter((o) => (!filter.status || o.packaging_Status === filter.status) && matchesOrder(o, q))
        .sort((a, b) => b.order_Date.localeCompare(a.order_Date)),
    [all, filter, q],
  );

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle="Live view of your branch's active orders. Packing is done by your packagers."
        actions={
          <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
            <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Refresh
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => {
          const n = f.status ? all.filter((o) => o.packaging_Status === f.status).length : all.length;
          return (
            <button
              key={f.key}
              onClick={() => router.replace(f.key === "all" ? "/branch/orders" : `/branch/orders?filter=${f.key}`)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm transition-colors",
                f.key === filter.key ? "border-green-600 bg-green-600 text-white" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300",
              )}
            >
              {f.label} <span className="opacity-70">({n})</span>
            </button>
          );
        })}
        <div className="relative ml-auto w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input className="bg-white pl-9" placeholder="Search orders" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {loading && !data ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
        </div>
      ) : orders.length ? (
        <OrderTable orders={orders} onOpen={setOpen} packer={packer} />
      ) : (
        <EmptyState icon={ClipboardList} title="No orders here" hint={q ? "Try a different search." : undefined} />
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  Order #{open.order_ID} <PaidBadge paid={open.isPaid} /> <PackagingBadge status={open.packaging_Status} />
                </DialogTitle>
                <DialogDescription>
                  {open.order_Type} · placed {dateTime(open.order_Date)} · {open.order_Status}
                  {packer(open) && ` · packed by ${packer(open)}`}
                </DialogDescription>
              </DialogHeader>
              <OrderLines order={open} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function BranchOrdersPage() {
  return (
    <Suspense>
      <BranchOrdersInner />
    </Suspense>
  );
}
