"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Package, Store } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { homeFor } from "@/components/RoleGuard";
import { BranchLoginForm } from "@/components/auth/BranchLoginForm";
import { PackagerLoginForm } from "@/components/auth/PackagerLoginForm";

type Tab = "branch" | "packager";

const COPY: Record<Tab, { badge: string; title: string; body: string; points: string[] }> = {
  branch: {
    badge: "Branch Shop Portal",
    title: "Run your branch.",
    body: "Keep your branch's stock, prices and trading hours up to date, and follow every order from placed to collected.",
    points: ["Stock from your retailer's catalogue", "Live order visibility", "Trading hours in one place"],
  },
  packager: {
    badge: "Packager Portal",
    title: "Pack orders, fast.",
    body: "Pick up new orders, tick items off as you pack, and hand over to customers and drivers.",
    points: ["Live order queue", "Item-by-item packing", "Collection confirmation"],
  },
};

function LoginInner() {
  const { session, ready } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const tab: Tab = params.get("as") === "packager" ? "packager" : "branch";
  const copy = COPY[tab];

  useEffect(() => {
    if (ready && session) router.replace(homeFor(session.role));
  }, [ready, session, router]);

  const setTab = (t: Tab) => router.replace(t === "packager" ? "/login?as=packager" : "/login");

  return (
    <div className="flex min-h-screen">
      <div
        className="relative hidden flex-col justify-between overflow-hidden bg-green-50 p-12 lg:flex lg:w-5/12"
        style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #bbf7d0 1px, transparent 0)", backgroundSize: "28px 28px" }}
      >
        <div className="absolute left-0 top-0 h-full w-1 bg-green-600" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="eMALL" className="h-20 w-auto self-start" />
        <div>
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-green-600/20 bg-green-600/10 px-3 py-1 text-xs font-medium tracking-wide text-green-700">
            <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
            {copy.badge}
          </span>
          <h2 className="mb-3 text-3xl font-semibold leading-tight text-gray-900">{copy.title}</h2>
          <p className="max-w-xs text-sm leading-relaxed text-gray-500">{copy.body}</p>
          <ul className="mt-10 space-y-3">
            {copy.points.map((p) => (
              <li key={p} className="flex items-center gap-3 text-sm text-gray-600">
                <span className="h-2 w-2 rounded-full bg-green-600" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-gray-400">© {new Date().getFullYear()} eMALL. All rights reserved.</p>
      </div>

      <div className="flex flex-1 items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="eMALL" className="mx-auto mb-8 h-20 w-auto lg:hidden" />
          <h1 className="text-2xl font-semibold text-gray-900">Sign in</h1>
          <p className="mb-6 mt-1 text-sm text-gray-500">Choose your account type.</p>

          <div role="tablist" className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1">
            {(
              [
                ["branch", "Branch Shop", Store],
                ["packager", "Packager", Package],
              ] as const
            ).map(([t, label, Icon]) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors",
                  tab === t ? "bg-white text-green-700 shadow-sm" : "text-gray-500 hover:text-gray-800",
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          {/* key: switching tabs resets the other form's state (e.g. a half-finished OTP step) */}
          {tab === "branch" ? <BranchLoginForm key="b" /> : <PackagerLoginForm key="p" />}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
