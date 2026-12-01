"use client";

import type { ReactNode } from "react";
import { Clock, ClipboardList, LayoutDashboard, Settings, ShoppingBag, Store, Users } from "lucide-react";
import { AppShell, type NavItem } from "@/components/AppShell";
import { RoleGuard, useRoleSession } from "@/components/RoleGuard";
import { useShop } from "@/lib/useShop";

const NAV: NavItem[] = [
  { name: "Overview", href: "/branch", icon: LayoutDashboard, exact: true },
  { name: "Products", href: "/branch/products", icon: ShoppingBag },
  { name: "Orders", href: "/branch/orders", icon: ClipboardList },
  { name: "Order history", href: "/branch/history", icon: Clock },
  { name: "Packagers", href: "/branch/packagers", icon: Users },
  { name: "Trading hours", href: "/branch/hours", icon: Store },
  { name: "Account", href: "/branch/account", icon: Settings },
];

function Shell({ children }: { children: ReactNode }) {
  const { profile } = useRoleSession("Branch Shop");
  const dto = useShop(profile.shopId).shop?.dto;
  return (
    <AppShell nav={NAV} roleLabel="Branch Shop" who={profile.shopName} where={dto?.mallName || dto?.retailShopName || undefined}>
      {children}
    </AppShell>
  );
}

export default function BranchLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard role="Branch Shop">
      <Shell>{children}</Shell>
    </RoleGuard>
  );
}
