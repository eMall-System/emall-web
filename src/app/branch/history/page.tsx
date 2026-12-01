"use client";

import { OrderHistory } from "@/components/OrderHistory";
import { useRoleSession } from "@/components/RoleGuard";

export default function BranchHistoryPage() {
  const { profile } = useRoleSession("Branch Shop");
  return <OrderHistory shopId={profile.shopId} />;
}
