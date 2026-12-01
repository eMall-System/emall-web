"use client";

import type { ReactNode } from "react";
import { Check, ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { date, imgSrc, money } from "@/lib/format";
import type { CartLine, Order } from "@/lib/types";

export function Badge({ tone, children }: { tone: "green" | "amber" | "blue" | "gray" | "red"; children: ReactNode }) {
  const tones = {
    green: "bg-green-50 text-green-700 ring-green-600/20",
    amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
    blue: "bg-blue-50 text-blue-700 ring-blue-600/20",
    gray: "bg-gray-50 text-gray-600 ring-gray-500/20",
    red: "bg-red-50 text-red-700 ring-red-600/20",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", tones[tone])}>
      {children}
    </span>
  );
}

export function PackagingBadge({ status }: { status: string }) {
  if (status === "Not Started") return <Badge tone="gray">Not started</Badge>;
  if (status === "Started") return <Badge tone="amber">Packing</Badge>;
  if (status === "Packaging Complete") return <Badge tone="green">Packed</Badge>;
  return <Badge tone="gray">{status}</Badge>;
}

export function PaidBadge({ paid }: { paid: boolean }) {
  return paid ? <Badge tone="green">Paid</Badge> : <Badge tone="red">Unpaid</Badge>;
}

/** "Size M · Red" for the variant the customer ordered. */
export function variantLabel(line: CartLine) {
  const v = line.variants;
  if (!v) return null;
  return [v.size && `Size ${v.size}`, v.rVarient?.colorName].filter(Boolean).join(" · ") || null;
}

export function ProductThumb({ b64, alt, size = 40 }: { b64?: string | null; alt: string; size?: number }) {
  const src = imgSrc(b64);
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- base64 data URIs; next/image adds nothing here
    <img src={src} alt={alt} width={size} height={size} className="shrink-0 rounded object-cover" style={{ width: size, height: size }} />
  ) : (
    <div className="flex shrink-0 items-center justify-center rounded bg-gray-100" style={{ width: size, height: size }}>
      <ImageOff className="h-4 w-4 text-gray-300" />
    </div>
  );
}

/**
 * The items of one order. `renderAction` adds a per-line control (e.g. the packer's "Packed" button);
 * without one, lines the packager has already packed get a "Packed" mark while packing is underway.
 */
export function OrderLines({ order, renderAction }: { order: Order; renderAction?: (line: CartLine) => ReactNode }) {
  const showPacked = !renderAction && order.packaging_Status === "Started";
  renderAction ??= showPacked ? (line) => (line.isPackaged ? <PackedMark /> : <span className="text-xs text-gray-400">To pack</span>) : undefined;
  return (
    <div className="divide-y divide-gray-100 rounded-lg border border-gray-100">
      {order.carts.map((line) => {
        const p = line.product?.dto;
        const variant = variantLabel(line);
        return (
          <div key={line.cartID} className="flex items-center gap-3 p-3">
            <ProductThumb b64={line.product?.image} alt={p?.prod_Name ?? "Product"} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900">{p?.prod_Name ?? "Unknown product"}</p>
              <p className="text-xs text-gray-500">
                {[variant, p?.prod_Weight && `${p.prod_Weight}`].filter(Boolean).join(" · ") || " "}
              </p>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold text-gray-900">× {line.quantity}</p>
              <p className="text-xs text-gray-500">{money(p?.price)}</p>
            </div>
            {renderAction && <div className="w-28 text-right">{renderAction(line)}</div>}
          </div>
        );
      })}
      <div className="flex justify-between bg-gray-50 p-3 text-sm font-semibold">
        <span>Order total</span>
        <span>{money(order.order_Price)}</span>
      </div>
    </div>
  );
}

export function PackedMark() {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700">
      <Check className="h-3.5 w-3.5" /> Packed
    </span>
  );
}

/** Compact table of orders; clicking a row calls onOpen. */
export function OrderTable({
  orders,
  onOpen,
  showPacking = true,
  actions,
  packer,
}: {
  orders: Order[];
  onOpen: (o: Order) => void;
  showPacking?: boolean;
  actions?: (o: Order) => ReactNode;
  /** Name of the packager handling the order, shown under the packing status. */
  packer?: (o: Order) => string | null | undefined;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
          <tr>
            <th className="px-4 py-3">Order</th>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Items</th>
            <th className="px-4 py-3">Total</th>
            <th className="px-4 py-3">Payment</th>
            {showPacking && <th className="px-4 py-3">Packing</th>}
            <th className="px-4 py-3">Status</th>
            {actions && <th className="px-4 py-3 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {orders.map((o) => (
            <tr key={o.order_ID} className="cursor-pointer hover:bg-gray-50" onClick={() => onOpen(o)}>
              <td className="px-4 py-3 font-medium text-gray-900">#{o.order_ID}</td>
              <td className="whitespace-nowrap px-4 py-3 text-gray-600">{date(o.order_Date)}</td>
              <td className="px-4 py-3 text-gray-600">{o.order_Type}</td>
              <td className="px-4 py-3 text-gray-600">{o.carts.reduce((n, c) => n + c.quantity, 0)}</td>
              <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">{money(o.order_Price)}</td>
              <td className="px-4 py-3">
                <PaidBadge paid={o.isPaid} />
              </td>
              {showPacking && (
                <td className="px-4 py-3">
                  <PackagingBadge status={o.packaging_Status} />
                  {packer?.(o) && <p className="mt-1 text-xs text-gray-500">{packer(o)}</p>}
                </td>
              )}
              <td className="max-w-[16rem] truncate px-4 py-3 text-gray-600" title={o.order_Status}>
                {o.order_Status}
              </td>
              {actions && (
                <td className="whitespace-nowrap px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                  {actions(o)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Case-insensitive search over order id, status and product names. */
export function matchesOrder(o: Order, q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return (
    String(o.order_ID).includes(s) ||
    o.order_Status.toLowerCase().includes(s) ||
    o.order_Type.toLowerCase().includes(s) ||
    o.carts.some((c) => c.product?.dto?.prod_Name.toLowerCase().includes(s))
  );
}
