"use client";

import { useMemo, useState } from "react";
import { Clock, Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, PageHeader } from "@/components/AppShell";
import { OrderLines, OrderTable, matchesOrder } from "@/components/orders";
import { orderAPI } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";
import type { Order } from "@/lib/types";

/** Collected (closed) orders of a shop. Shared by the Packager and Branch dashboards. */
export function OrderHistory({ shopId }: { shopId: number }) {
  const { data, loading, error } = useLoad(() => orderAPI.getCollectedOrders(shopId), [shopId]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Order | null>(null);

  const orders = useMemo(
    () => (data ?? []).filter((o) => matchesOrder(o, q)).sort((a, b) => b.order_Date.localeCompare(a.order_Date)),
    [data, q],
  );

  return (
    <>
      <PageHeader title="Order history" subtitle="Orders collected by customers. Delivery orders appear once delivered." />

      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input className="bg-white pl-9" placeholder="Search order, product or status" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
        </div>
      ) : orders.length ? (
        <OrderTable orders={orders} showPacking={false} onOpen={setOpen} />
      ) : (
        <EmptyState icon={Clock} title={q ? "No matching orders" : "No completed orders yet"} />
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle>Order #{open.order_ID}</DialogTitle>
                <DialogDescription>
                  {open.order_Type} · placed {dateTime(open.order_Date)} · {open.order_Status}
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
