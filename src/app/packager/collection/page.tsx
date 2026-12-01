"use client";

import { useMemo, useState } from "react";
import { Loader2, PackageCheck, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, PageHeader } from "@/components/AppShell";
import { OrderLines, OrderTable, PaidBadge, matchesOrder } from "@/components/orders";
import { useRoleSession } from "@/components/RoleGuard";
import { orderAPI } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";
import type { Order } from "@/lib/types";

const isDelivery = (o: Order) => /deliver/i.test(o.order_Type);

export default function CollectionPage() {
  const { profile } = useRoleSession("Packager");
  const { data, loading, error, reload } = useLoad(() => orderAPI.getPackagedOrders(profile.shopId), [profile.shopId], 30_000);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);

  const orders = useMemo(() => (data ?? []).filter((o) => matchesOrder(o, q)), [data, q]);

  const handOver = async (o: Order) => {
    setBusy(true);
    try {
      await orderAPI.markCollected(o.order_ID);
      toast.success(isDelivery(o) ? `Order #${o.order_ID} handed to the driver` : `Order #${o.order_ID} collected`);
      setOpen(null);
      await reload(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update the order.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Ready for collection"
        subtitle="Packed orders waiting for the customer or a driver."
        actions={
          <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
            <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Refresh
          </Button>
        }
      />

      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input className="bg-white pl-9" placeholder="Search order, product or status" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {loading && !data ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
        </div>
      ) : orders.length ? (
        <OrderTable
          orders={orders}
          showPacking={false}
          onOpen={setOpen}
          actions={(o) => (
            <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => setOpen(o)}>
              {isDelivery(o) ? "Hand to driver" : "Collected"}
            </Button>
          )}
        />
      ) : (
        <EmptyState icon={PackageCheck} title={q ? "No matching orders" : "Nothing waiting for collection"} />
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  Order #{open.order_ID} <PaidBadge paid={open.isPaid} />
                </DialogTitle>
                <DialogDescription>
                  {open.order_Type} · placed {dateTime(open.order_Date)}
                </DialogDescription>
              </DialogHeader>
              <OrderLines order={open} />
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(null)}>
                  Close
                </Button>
                <Button className="bg-green-600 hover:bg-green-700" disabled={busy} onClick={() => handOver(open)}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isDelivery(open) ? "Confirm handed to driver" : "Confirm collected by customer"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
