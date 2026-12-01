"use client";

import { useMemo, useState } from "react";
import { Loader2, Pencil, Plus, Search, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, PageHeader } from "@/components/AppShell";
import { Badge, ProductThumb } from "@/components/orders";
import { ProductForm } from "@/components/branch/ProductForm";
import { useRoleSession } from "@/components/RoleGuard";
import { productAPI } from "@/lib/api";
import { finalPrice, money } from "@/lib/format";
import { totalStock } from "@/lib/stock";
import { useLoad } from "@/lib/useLoad";
import { useShop } from "@/lib/useShop";
import type { BranchProduct, BranchProductDto, BranchProductInput, RetailProduct } from "@/lib/types";

type Mode = null | { kind: "pick" } | { kind: "add"; retail: RetailProduct } | { kind: "edit"; product: BranchProduct } | { kind: "remove"; product: BranchProduct };

const lc = (s?: string | null) => (s ?? "").trim().toLowerCase();

const catalogueEntry = (catalogue: RetailProduct[], p: BranchProductDto) => catalogue.find((r) => r.dto!.rProd_ID === p.rProd_ID);

export default function BranchProductsPage() {
  const { profile } = useRoleSession("Branch Shop");
  const { shopId } = profile;
  const rShopId = useShop(shopId).shop?.dto?.rShop_ID;

  const products = useLoad(() => productAPI.getBranchProducts(shopId), [shopId]);
  const catalogue = useLoad(() => (rShopId ? productAPI.getRetailCatalogue(rShopId) : Promise.resolve([])), [rShopId]);

  const [q, setQ] = useState("");
  const [pickQ, setPickQ] = useState("");
  const [mode, setMode] = useState<Mode>(null);
  const [busy, setBusy] = useState(false);

  const list = useMemo(
    () =>
      (products.data ?? []).filter((p) => {
        const s = lc(q);
        return !s || lc(p.dto!.prod_Name).includes(s) || lc(p.dto!.prod_Categ).includes(s);
      }),
    [products.data, q],
  );

  // Catalogue items this branch doesn't stock yet.
  const available = useMemo(() => {
    const stocked = new Set((products.data ?? []).map((p) => p.dto!.rProd_ID));
    const s = lc(pickQ);
    return (catalogue.data ?? []).filter(
      (r) => !stocked.has(r.dto!.rProd_ID) && (!s || lc(r.dto!.prod_Name).includes(s) || lc(r.dto!.prod_Categ).includes(s)),
    );
  }, [catalogue.data, products.data, pickQ]);

  const save = async (action: () => Promise<unknown>, msg: string) => {
    try {
      await action();
      toast.success(msg);
      setMode(null);
      await products.reload(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  const remove = async (p: BranchProduct) => {
    setBusy(true);
    await save(() => productAPI.remove(p.dto!.prod_ID), `${p.dto!.prod_Name} removed from your branch`);
    setBusy(false);
  };

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Stock items from your retailer's catalogue and set your own prices."
        actions={
          <Button className="bg-green-600 hover:bg-green-700" onClick={() => setMode({ kind: "pick" })} disabled={!rShopId}>
            <Plus className="h-4 w-4" /> Add product
          </Button>
        }
      />

      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input className="bg-white pl-9" placeholder="Search your products" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {products.error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{products.error}</p>}

      {products.loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
        </div>
      ) : list.length ? (
        <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {list.map((p) => {
                const d = p.dto!;
                const stock = totalStock(d);
                const pays = finalPrice(d.price, d.discPerc, d.discAmount);
                return (
                  <tr key={d.prod_ID}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ProductThumb b64={p.image} alt={d.prod_Name} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-gray-900">{d.prod_Name}</p>
                          {d.hasVariant && <p className="text-xs text-gray-500">{d.variants.length} colour/size options</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{[d.prod_Categ, d.prod_Subcateg].filter(Boolean).join(" › ")}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {pays < d.price ? (
                        <>
                          <span className="font-medium text-gray-900">{money(pays)}</span>{" "}
                          <span className="text-xs text-gray-400 line-through">{money(d.price)}</span>
                        </>
                      ) : (
                        <span className="font-medium text-gray-900">{money(d.price)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {stock === 0 ? <Badge tone="red">Out of stock</Badge> : stock <= 5 ? <Badge tone="amber">{stock} left</Badge> : <span className="text-gray-700">{stock}</span>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Button size="sm" variant="ghost" onClick={() => setMode({ kind: "edit", product: p })} aria-label={`Edit ${d.prod_Name}`}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => setMode({ kind: "remove", product: p })}
                        aria-label={`Remove ${d.prod_Name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={ShoppingBag}
          title={q ? "No matching products" : "No products yet"}
          hint={q ? undefined : "Use “Add product” to stock items from your retailer's catalogue."}
        />
      )}

      {/* Pick from catalogue */}
      <Dialog open={mode?.kind === "pick"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Add a product</DialogTitle>
            <DialogDescription>Choose an item from your retailer&apos;s catalogue.</DialogDescription>
          </DialogHeader>
          <Input placeholder="Search the catalogue" value={pickQ} onChange={(e) => setPickQ(e.target.value)} autoFocus />
          {catalogue.loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-green-600" />
            </div>
          ) : catalogue.error ? (
            <p className="text-sm text-red-600">{catalogue.error}</p>
          ) : available.length ? (
            <div className="divide-y divide-gray-100 rounded-lg border border-gray-100">
              {available.map((r) => (
                <button
                  key={r.dto!.rProd_ID}
                  onClick={() => setMode({ kind: "add", retail: r })}
                  className="flex w-full items-center gap-3 p-3 text-left hover:bg-gray-50"
                >
                  <ProductThumb b64={r.image} alt={r.dto!.prod_Name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900">{r.dto!.prod_Name}</p>
                    <p className="text-xs text-gray-500">{[r.dto!.prod_Categ, r.dto!.prod_Subcateg].filter(Boolean).join(" › ")}</p>
                  </div>
                  <span className="text-sm text-gray-600">{money(r.dto!.price)}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-gray-500">
              {pickQ ? "No matches." : "You already stock everything in the catalogue."}
            </p>
          )}
        </DialogContent>
      </Dialog>

      {/* Add / edit */}
      <Dialog open={mode?.kind === "add" || mode?.kind === "edit"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{mode?.kind === "edit" ? "Edit product" : "Stock this product"}</DialogTitle>
            <DialogDescription>Price, discount and stock apply to your branch only.</DialogDescription>
          </DialogHeader>
          {mode?.kind === "add" && (
            <ProductForm
              shopId={shopId}
              retail={mode.retail}
              onCancel={() => setMode({ kind: "pick" })}
              onSubmit={(input: BranchProductInput) => save(() => productAPI.add(input), `${mode.retail.dto!.prod_Name} added`)}
            />
          )}
          {mode?.kind === "edit" && (
            <ProductForm
              key={mode.product.dto!.prod_ID}
              shopId={shopId}
              existing={mode.product.dto!}
              retail={catalogueEntry(catalogue.data ?? [], mode.product.dto!)}
              onCancel={() => setMode(null)}
              onSubmit={(input) => save(() => productAPI.update(mode.product.dto!.prod_ID, input), "Changes saved")}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Remove */}
      <Dialog open={mode?.kind === "remove"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent className="sm:max-w-md">
          {mode?.kind === "remove" && (
            <>
              <DialogHeader>
                <DialogTitle>Remove {mode.product.dto!.prod_Name}?</DialogTitle>
                <DialogDescription>Customers won&apos;t see it at your branch any more. You can add it again later from the catalogue.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setMode(null)}>
                  Cancel
                </Button>
                <Button variant="destructive" disabled={busy} onClick={() => remove(mode.product)}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Remove
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
