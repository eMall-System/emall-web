"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { Session } from "@/lib/session";
import type { Role } from "@/lib/types";

export const homeFor = (role: Role) => (role === "Branch Shop" ? "/branch" : "/packager/orders");

/**
 * Renders children only for a signed-in user of `role`. Anyone else is sent to their own
 * dashboard (wrong role) or to /login (signed out). This is UX only: the API enforces access.
 */
export function RoleGuard({ role, children }: { role: Role; children: ReactNode }) {
  const { session, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/login");
    else if (session.role !== role) router.replace(homeFor(session.role));
  }, [ready, session, role, router]);

  if (!ready || session?.role !== role) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }
  return <>{children}</>;
}

/** The current session, narrowed to one role. Only call inside that role's RoleGuard. */
export function useRoleSession<R extends Role>(role: R): Extract<Session, { role: R }> {
  const { session } = useAuth();
  if (session?.role !== role) throw new Error(`useRoleSession("${role}") used outside its RoleGuard`);
  return session as Extract<Session, { role: R }>;
}
