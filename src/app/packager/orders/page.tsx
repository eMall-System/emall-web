"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, Package, PackageOpen, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, PageHeader } from "@/components/AppShell";
import { OrderLines, OrderTable, PackedMark, PaidBadge } from "@/components/orders";
import { useRoleSession } from "@/components/RoleGuard";
import { orderAPI } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";
import type { Order } from "@/lib/types";

export default function PackagerOrdersPage() {
  const { profile } = useRoleSession("Packager");
  const { shopId, pacID } = profile;

  const { data, loading, error, reload } = useLoad(() => orderAPI.getShopOrders(shopId), [shopId], 30_000);

  // Lines marked packed since the last refresh (the server's isPackaged covers everything earlier).
  const [packed, setPacked] = useState<Record<number, number[]>>({});
  const [openId, setOpenId] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const all = data ?? [];
  const started = all.filter((o) => o.packaging_Status === "Started");
  const mine = started.filter((o) => o.pacID === pacID);
  const colleagues = started.filter((o) => o.pacID !== pacID);
  const queue = all.filter((o) => o.packaging_Status === "Not Started");
  const open = [...mine, ...colleagues, ...queue].find((o) => o.order_ID === openId) ?? null;
  const isMine = (o: Order) => o.packaging_Status === "Started" && o.pacID === pacID;
  const packedOf = (o: Order) => [...o.carts.filter((c) => c.isPackaged).map((c) => c.cartID), ...(packed[o.order_ID] ?? [])];
  const allPacked = (o: Order) => o.carts.length > 0 && o.carts.every((c) => packedOf(o).includes(c.cartID));
  const packedCount = (o: Order) => o.carts.filter((c) => packedOf(o).includes(c.cartID)).length;

  const run = async (key: string, action: () => Promise<unknown>, success: string) => {
    setBusy(key);
    try {
      await action();
      toast.success(success);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(null);
    }
  };

  const start = async (o: Order) => {
    if (!o.isPaid && !confirm(`Order #${o.order_ID} is not marked as paid yet. Start packing anyway?`)) return;
    if (await run(`start-${o.order_ID}`, () => orderAPI.startPacking(o.order_ID, pacID), `Started packing order #${o.order_ID}`)) {
      await reload(true);
      setOpenId(o.order_ID);
    }
  };

  const packLine = async (o: Order, cartId: number) => {
    setBusy(`line-${cartId}`);
    try {
      await orderAPI.packLine(o.order_ID, cartId);
      setPacked((p) => ({ ...p, [o.order_ID]: [...(p[o.order_ID] ?? []), cartId] }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not mark item as packed.");
    } finally {
      setBusy(null);
    }
  };

  const complete = async (o: Order) => {
    if (await run(`done-${o.order_ID}`, () => orderAPI.completePacking(o.order_ID, pacID), `Order #${o.order_ID} packed and ready for collection`)) {
      setOpenId(null);
      await reload(true);
    }
  };

  const startButton = (o: Order) => (
    <Button size="sm" className="bg-green-600 hover:bg-green-700" disabled={busy === `start-${o.order_ID}`} onClick={() => start(o)}>
      {busy === `start-${o.order_ID}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
      Start
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Orders to pack"
        subtitle="New orders refresh every 30 seconds."
        actions={
          <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
            <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Refresh
          </Button>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {loading && !data ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
        </div>
      ) : (
        <div className="space-y-8">
          {mine.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">In progress — yours</h2>
              <OrderTable
                orders={mine}
                onOpen={(o) => setOpenId(o.order_ID)}
                actions={(o) => (
                  <Button size="sm" variant="outline" onClick={() => setOpenId(o.order_ID)}>
                    <PackageOpen className="h-4 w-4" /> Continue
                  </Button>
                )}
              />
            </section>
          )}

          {colleagues.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">Being packed by a colleague</h2>
              <OrderTable orders={colleagues} onOpen={(o) => setOpenId(o.order_ID)} />
            </section>
          )}

          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">Waiting to be packed</h2>
            {queue.length ? (
              <OrderTable orders={queue} onOpen={(o) => setOpenId(o.order_ID)} actions={startButton} />
            ) : (
              <EmptyState icon={Package} title="No new orders" hint="New orders for your shop will appear here." />
            )}
          </section>
        </div>
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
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

              {!open.isPaid && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  Payment for this order hasn&apos;t been confirmed yet.
                </div>
              )}

              <OrderLines
                order={open}
                renderAction={
                  isMine(open)
                    ? (line) =>
                        packedOf(open).includes(line.cartID) ? (
                          <PackedMark />
                        ) : (
                          <Button size="sm" variant="outline" disabled={busy === `line-${line.cartID}`} onClick={() => packLine(open, line.cartID)}>
                            {busy === `line-${line.cartID}` && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            Mark packed
                          </Button>
                        )
                    : undefined
                }
              />

              <div className="flex justify-end gap-2">
                {isMine(open) ? (
                  <Button
                    className="bg-green-600 hover:bg-green-700"
                    disabled={!allPacked(open) || busy === `done-${open.order_ID}`}
                    onClick={() => complete(open)}
                    title={allPacked(open) ? undefined : "Mark every item as packed first"}
                  >
                    {busy === `done-${open.order_ID}` && <Loader2 className="h-4 w-4 animate-spin" />}
                    Packing complete ({packedCount(open)}/{open.carts.length})
                  </Button>
                ) : open.packaging_Status === "Not Started" ? (
                  startButton(open)
                ) : (
                  <p className="text-sm text-gray-500">A colleague is packing this order.</p>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
