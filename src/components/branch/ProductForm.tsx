"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductThumb } from "@/components/orders";
import { cn } from "@/lib/utils";
import { finalPrice, money } from "@/lib/format";
import type { BranchProductDto, BranchProductInput, RetailProduct } from "@/lib/types";

type Discount = "none" | "percent" | "amount";

/** One stock row per colour × size the retailer offers (a colour with no sizes gets one row). */
interface StockRow {
  key: string;
  id?: number; // existing branch variant id
  colorId: number;
  colorName: string;
  size: string;
  quantity: string;
}

function buildRows(retail: RetailProduct | undefined, existing: BranchProductDto | undefined): StockRow[] {
  const rows: StockRow[] = [];
  const seen = new Set<string>();

  for (const colour of retail?.dto?.variants ?? []) {
    if (colour.id == null) continue;
    for (const size of colour.sizes.length ? colour.sizes : [""]) {
      const key = `${colour.id}|${size}`;
      const have = existing?.variants.find((v) => v.rVarient?.id === colour.id && v.size === size);
      rows.push({ key, id: have?.id, colorId: colour.id, colorName: colour.colorName, size, quantity: String(have?.quantity ?? 0) });
      seen.add(key);
    }
  }
  // Variants the branch stocks that the retailer no longer lists: keep them editable.
  for (const v of existing?.variants ?? []) {
    const colorId = v.rVarient?.id;
    if (colorId == null || seen.has(`${colorId}|${v.size}`)) continue;
    rows.push({ key: `${colorId}|${v.size}`, id: v.id, colorId, colorName: v.rVarient?.colorName ?? "", size: v.size, quantity: String(v.quantity) });
  }
  return rows;
}

const num = (s: string) => (s.trim() === "" ? null : Number(s));

export function ProductForm({
  shopId,
  retail,
  existing,
  onSubmit,
  onCancel,
}: {
  shopId: number;
  /** The retail catalogue product being stocked (may be missing when editing an old listing). */
  retail?: RetailProduct;
  existing?: BranchProductDto;
  onSubmit: (input: BranchProductInput) => Promise<void>;
  onCancel: () => void;
}) {
  const base = existing ?? retail?.dto;
  const hasVariants = !!(existing?.hasVariant || retail?.dto?.hasVariant);

  const [price, setPrice] = useState(String(base?.price ?? ""));
  const [discount, setDiscount] = useState<Discount>(base?.discPerc ? "percent" : base?.discAmount ? "amount" : "none");
  const [discValue, setDiscValue] = useState(String(base?.discPerc || base?.discAmount || ""));
  const [quantity, setQuantity] = useState(String(existing?.quantity ?? 0));
  const [rows, setRows] = useState<StockRow[]>(() => buildRows(retail, existing));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const preview = useMemo(() => {
    const p = num(price);
    if (p == null || Number.isNaN(p)) return null;
    const d = num(discValue) ?? 0;
    return finalPrice(p, discount === "percent" ? d : null, discount === "amount" ? d : null);
  }, [price, discount, discValue]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = num(price);
    const d = discount === "none" ? null : num(discValue);
    const qty = Number(quantity);

    const problem =
      p == null || Number.isNaN(p) || p < 0
        ? "Enter a valid price."
        : discount !== "none" && (d == null || Number.isNaN(d) || d < 0)
          ? "Enter a valid discount."
          : discount === "percent" && d! > 100
            ? "A percentage discount can't be more than 100."
            : discount === "amount" && d! > p
              ? "The discount can't be more than the price."
              : !hasVariants && (!Number.isInteger(qty) || qty < 0)
                ? "Quantity must be a whole number, 0 or more."
                : hasVariants && rows.some((r) => !/^\d+$/.test(r.quantity.trim()))
                  ? "Every stock quantity must be a whole number, 0 or more."
                  : null;
    setError(problem);
    if (problem) return;

    const variants = hasVariants
      ? rows.map((r) => ({ id: r.id, colorId: r.colorId, size: r.size, quantity: Number(r.quantity) }))
      : [];

    setBusy(true);
    try {
      await onSubmit({
        rProdId: retail?.dto?.rProd_ID ?? existing?.rProd_ID ?? 0,
        shopId,
        price: p,
        discPerc: discount === "percent" ? d : null,
        discAmount: discount === "amount" ? d : null,
        quantity: hasVariants ? variants.reduce((n, v) => n + v.quantity, 0) : qty,
        variants,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
        <ProductThumb b64={retail?.image} alt={base?.prod_Name ?? ""} size={48} />
        <div className="min-w-0">
          <p className="truncate font-medium text-gray-900">{base?.prod_Name}</p>
          <p className="text-xs text-gray-500">
            {[base?.prod_Categ, base?.prod_Subcateg].filter(Boolean).join(" › ")}
            {retail?.dto && ` · retailer price ${money(retail.dto.price)}`}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pf-price">Your price (R)</Label>
          <Input id="pf-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Discount</Label>
          <div className="flex gap-2">
            <select
              className="h-9 rounded-md border border-input bg-transparent px-2 text-sm"
              value={discount}
              onChange={(e) => setDiscount(e.target.value as Discount)}
            >
              <option value="none">None</option>
              <option value="percent">%</option>
              <option value="amount">R off</option>
            </select>
            <Input inputMode="decimal" disabled={discount === "none"} value={discount === "none" ? "" : discValue} onChange={(e) => setDiscValue(e.target.value)} />
          </div>
        </div>
      </div>
      {preview != null && <p className="-mt-2 text-sm text-gray-500">Customers pay {money(preview)}</p>}

      {hasVariants ? (
        <div className="space-y-2">
          <Label>Stock by colour and size</Label>
          {rows.length ? (
            <div className="max-h-64 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-100">
              {rows.map((r, i) => (
                <div key={r.key} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <span className="flex-1">
                    {r.colorName || "Colour"}
                    {r.size && <span className="text-gray-500"> · {r.size}</span>}
                  </span>
                  <Input
                    className="w-24"
                    inputMode="numeric"
                    aria-label={`Quantity for ${r.colorName} ${r.size}`}
                    value={r.quantity}
                    onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)))}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The retailer hasn&apos;t set up colours or sizes for this product yet.</p>
          )}
        </div>
      ) : (
        <div className="space-y-1.5 sm:w-1/2">
          <Label htmlFor="pf-qty">Quantity in stock</Label>
          <Input id="pf-qty" inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className={cn("flex justify-end gap-2")}>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy} className="bg-green-600 hover:bg-green-700">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {existing ? "Save changes" : "Add to my branch"}
        </Button>
      </div>
    </form>
  );
}
