"use client";

import type { ReactNode } from "react";
import { Clock, Package, PackageCheck, UserCog } from "lucide-react";
import { AppShell, type NavItem } from "@/components/AppShell";
import { RoleGuard, useRoleSession } from "@/components/RoleGuard";
import { useShopName } from "@/lib/useShop";

const NAV: NavItem[] = [
  { name: "Orders to pack", href: "/packager/orders", icon: Package },
  { name: "Ready for collection", href: "/packager/collection", icon: PackageCheck },
  { name: "History", href: "/packager/history", icon: Clock },
  { name: "Account", href: "/packager/account", icon: UserCog },
];

function Shell({ children }: { children: ReactNode }) {
  const { profile } = useRoleSession("Packager");
  const shopName = useShopName(profile.shopId);
  return (
    <AppShell nav={NAV} roleLabel="Packager" who={profile.fullNames || profile.username} where={shopName ?? undefined}>
      {children}
    </AppShell>
  );
}

export default function PackagerLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard role="Packager">
      <Shell>{children}</Shell>
    </RoleGuard>
  );
}
