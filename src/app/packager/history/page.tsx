"use client";

import { OrderHistory } from "@/components/OrderHistory";
import { useRoleSession } from "@/components/RoleGuard";

export default function PackagerHistoryPage() {
  const { profile } = useRoleSession("Packager");
  return <OrderHistory shopId={profile.shopId} />;
}
