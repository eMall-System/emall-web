"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/AppShell";
import { useRoleSession } from "@/components/RoleGuard";
import { shopAPI } from "@/lib/api";
import { useShop } from "@/lib/useShop";

// The backend accepts .NET DayOfWeek names.
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

interface Day {
  open: boolean;
  start: string; // "HH:mm"
  closing: string;
}

const hhmm = (t: string) => t.slice(0, 5);

export default function TradingHoursPage() {
  const { profile } = useRoleSession("Branch Shop");
  const { shop, error, reload } = useShop(profile.shopId);
  const [days, setDays] = useState<Record<string, Day> | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!shop || days) return;
    const init: Record<string, Day> = {};
    for (const d of DAYS) {
      const t = shop.times.find((x) => x.weekday.toLowerCase() === d.toLowerCase());
      init[d] = t ? { open: true, start: hhmm(t.start), closing: hhmm(t.closing) } : { open: false, start: "09:00", closing: "17:00" };
    }
    setDays(init);
  }, [shop, days]);

  const set = (d: string, patch: Partial<Day>) => setDays((all) => ({ ...all!, [d]: { ...all![d], ...patch } }));

  const save = async () => {
    if (!days) return;
    const bad = DAYS.find((d) => days[d].open && (!days[d].start || !days[d].closing || days[d].closing <= days[d].start));
    if (bad) return toast.error(`${bad}: closing time must be after opening time.`);

    setBusy(true);
    try {
      await shopAPI.updateShopTimes(
        profile.shopId,
        DAYS.filter((d) => days[d].open).map((d) => ({ weekday: d, start: `${days[d].start}:00`, closing: `${days[d].closing}:00` })),
      );
      toast.success("Trading hours saved");
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save trading hours.");
    } finally {
      setBusy(false);
    }
  };

  const copyMonday = () => setDays((all) => Object.fromEntries(DAYS.map((d) => [d, ["Saturday", "Sunday"].includes(d) ? all![d] : { ...all!.Monday }])));

  return (
    <>
      <PageHeader title="Trading hours" subtitle="When customers can collect from your branch." />
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {!days ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
        </div>
      ) : (
        <Card className="max-w-2xl">
          <CardContent className="divide-y divide-gray-100">
            {DAYS.map((d) => (
              <div key={d} className="flex flex-wrap items-center gap-3 py-3">
                <label className="flex w-36 items-center gap-2 text-sm font-medium text-gray-800">
                  <input type="checkbox" className="h-4 w-4 accent-green-600" checked={days[d].open} onChange={(e) => set(d, { open: e.target.checked })} />
                  {d}
                </label>
                {days[d].open ? (
                  <div className="flex items-center gap-2 text-sm">
                    <Input type="time" className="w-32" value={days[d].start} onChange={(e) => set(d, { start: e.target.value })} aria-label={`${d} opening`} />
                    <span className="text-gray-400">to</span>
                    <Input type="time" className="w-32" value={days[d].closing} onChange={(e) => set(d, { closing: e.target.value })} aria-label={`${d} closing`} />
                  </div>
                ) : (
                  <span className="text-sm text-gray-400">Closed</span>
                )}
              </div>
            ))}
            <div className="flex flex-wrap justify-between gap-2 pt-4">
              <Button variant="outline" onClick={copyMonday}>
                Copy Monday to weekdays
              </Button>
              <Button className="bg-green-600 hover:bg-green-700" onClick={save} disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Save hours
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
