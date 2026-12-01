"use client";

import Link from "next/link";
import { AlertTriangle, ClipboardList, Loader2, Package, PackageCheck, ShoppingBag, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Detail, PageHeader } from "@/components/AppShell";
import { Badge } from "@/components/orders";
import { useRoleSession } from "@/components/RoleGuard";
import { orderAPI, productAPI } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";
import { useShop } from "@/lib/useShop";
import { totalStock } from "@/lib/stock";

const LOW_STOCK = 5;

function Stat({ icon: Icon, label, value, href }: { icon: LucideIcon; label: string; value: number | string; href: string }) {
  return (
    <Link href={href} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">{label}</span>
        <Icon className="h-5 w-5 text-green-600" />
      </div>
      <p className="mt-2 text-3xl font-semibold text-gray-900">{value}</p>
    </Link>
  );
}

export default function BranchOverview() {
  const { profile } = useRoleSession("Branch Shop");
  const { shop } = useShop(profile.shopId);
  const { data, loading, error } = useLoad(
    async () => {
      const [orders, products] = await Promise.all([orderAPI.getShopOrders(profile.shopId), productAPI.getBranchProducts(profile.shopId)]);
      return { orders, products };
    },
    [profile.shopId],
    60_000,
  );

  const orders = data?.orders ?? [];
  const count = (s: string) => orders.filter((o) => o.packaging_Status === s).length;
  const lowStock = (data?.products ?? []).filter((p) => totalStock(p.dto!) <= LOW_STOCK);

  return (
    <>
      <PageHeader title={profile.shopName} subtitle="Today at a glance" />
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {loading && !data ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={ClipboardList} label="New orders" value={count("Not Started")} href="/branch/orders?filter=new" />
            <Stat icon={Package} label="Being packed" value={count("Started")} href="/branch/orders?filter=packing" />
            <Stat icon={PackageCheck} label="Ready for collection" value={count("Packaging Complete")} href="/branch/orders?filter=ready" />
            <Stat icon={ShoppingBag} label="Products listed" value={data?.products.length ?? 0} href="/branch/products" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" /> Low stock
                </CardTitle>
              </CardHeader>
              <CardContent>
                {lowStock.length ? (
                  lowStock.slice(0, 8).map((p) => (
                    <Detail key={p.dto!.prod_ID} label={p.dto!.prod_Name} value={`${totalStock(p.dto!)} left`} />
                  ))
                ) : (
                  <p className="text-sm text-gray-500">Nothing at or below {LOW_STOCK} units.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Branch details</CardTitle>
              </CardHeader>
              <CardContent>
                <Detail label="Retailer" value={shop?.dto?.retailShopName} />
                <Detail label="Mall" value={shop?.dto?.mallName} />
                <Detail label="Username" value={profile.username} />
                <Detail
                  label="Status"
                  value={shop?.dto ? shop.dto.active === 1 ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Inactive</Badge> : null}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
