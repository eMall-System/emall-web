"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { homeFor } from "@/components/RoleGuard";

/** Routes by the role in the stored token: Branch → /branch, Packager → /packager, else /login. */
export default function Home() {
  const { session, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready) router.replace(session ? homeFor(session.role) : "/login");
  }, [ready, session, router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-green-600" />
    </div>
  );
}
