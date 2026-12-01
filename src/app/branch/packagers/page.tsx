"use client";

import { useState } from "react";
import { Loader2, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, PageHeader } from "@/components/AppShell";
import { Badge } from "@/components/orders";
import { PasswordInput, checkNewPassword } from "@/components/auth/password";
import { useRoleSession } from "@/components/RoleGuard";
import { shopAPI } from "@/lib/api";
import { date } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";
import type { Packager } from "@/lib/types";

const EMPTY = { fullnames: "", email: "", phone: "", password: "", confirm: "" };

function validate(f: typeof EMPTY) {
  if (f.fullnames.trim().split(/\s+/).length < 2) return "Enter the packager's first name and surname.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return "Enter a valid email address — their login details are sent there.";
  if (!/^0\d{9}$/.test(f.phone.replace(/\s/g, ""))) return "Enter a 10-digit phone number starting with 0.";
  return checkNewPassword(f.password, f.confirm);
}

export default function BranchPackagersPage() {
  const { profile } = useRoleSession("Branch Shop");
  const { shopId } = profile;
  const { data, loading, error, reload } = useLoad(() => shopAPI.getPackagers(shopId), [shopId]);

  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const [toggling, setToggling] = useState<Packager | null>(null);
  const [busy, setBusy] = useState(false);

  const packagers = [...(data ?? [])].sort(
    (a, b) => Number(b.active) - Number(a.active) || (a.user?.uFullnames ?? "").localeCompare(b.user?.uFullnames ?? ""),
  );

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate(form);
    setFormError(problem);
    if (problem) return;

    setBusy(true);
    try {
      await shopAPI.addPackager(shopId, {
        fullnames: form.fullnames.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/\s/g, ""),
        password: form.password,
      });
      toast.success(`${form.fullnames.trim()} added. Their username and password have been emailed to ${form.email.trim()}.`);
      setAdding(false);
      setForm(EMPTY);
      await reload(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not add the packager.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (p: Packager) => {
    setBusy(true);
    try {
      await shopAPI.setPackagerActive(p.roleID, !p.active);
      toast.success(p.active ? `${p.user?.uFullnames} can no longer sign in` : `${p.user?.uFullnames} can sign in again`);
      setToggling(null);
      await reload(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update the packager.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Packagers"
        subtitle="Staff who pack this branch's orders. Each has their own login."
        actions={
          <Button className="bg-green-600 hover:bg-green-700" onClick={() => setAdding(true)}>
            <UserPlus className="h-4 w-4" /> Add packager
          </Button>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
        </div>
      ) : packagers.length ? (
        <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Added</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {packagers.map((p) => (
                <tr key={p.roleID} className={p.active ? undefined : "text-gray-400"}>
                  <td className="px-4 py-3 font-medium text-gray-900">{p.user?.uFullnames ?? "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.username ?? "—"}</td>
                  <td className="px-4 py-3">
                    <p>{p.user?.uEmail}</p>
                    <p className="text-xs text-gray-500">{p.user?.uPhone}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{p.user?.accountCreated ? date(p.user.accountCreated) : "—"}</td>
                  <td className="px-4 py-3">{p.active ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Deactivated</Badge>}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className={p.active ? "text-red-600 hover:bg-red-50 hover:text-red-700" : undefined}
                      onClick={() => setToggling(p)}
                    >
                      {p.active ? "Deactivate" : "Reactivate"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={Users} title="No packagers yet" hint="Add the staff who pack your branch's orders." />
      )}

      {/* Add */}
      <Dialog
        open={adding}
        onOpenChange={(o) => {
          setAdding(o);
          if (!o) setFormError(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add a packager</DialogTitle>
            <DialogDescription>
              We&apos;ll email them their packager username (eP…) and this password. Ask them to change it after signing in.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={add} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="pk-name">Full names</Label>
              <Input id="pk-name" autoComplete="off" value={form.fullnames} onChange={set("fullnames")} autoFocus />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pk-email">Email</Label>
                <Input id="pk-email" type="email" autoComplete="off" value={form.email} onChange={set("email")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pk-phone">Phone</Label>
                <Input id="pk-phone" inputMode="tel" autoComplete="off" placeholder="0712345678" value={form.phone} onChange={set("phone")} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pk-pass">Starting password</Label>
              <PasswordInput id="pk-pass" autoComplete="new-password" value={form.password} onChange={set("password")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pk-confirm">Confirm password</Label>
              <PasswordInput id="pk-confirm" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
            </div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdding(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy} className="bg-green-600 hover:bg-green-700">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Add packager
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Deactivate / reactivate */}
      <Dialog open={!!toggling} onOpenChange={(o) => !o && setToggling(null)}>
        <DialogContent className="sm:max-w-md">
          {toggling && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {toggling.active ? "Deactivate" : "Reactivate"} {toggling.user?.uFullnames}?
                </DialogTitle>
                <DialogDescription>
                  {toggling.active
                    ? "They'll be signed out straight away and won't be able to sign in. Orders they've packed are kept."
                    : "They'll be able to sign in again with their existing username and password."}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setToggling(null)}>
                  Cancel
                </Button>
                <Button variant={toggling.active ? "destructive" : "default"} disabled={busy} onClick={() => toggle(toggling)}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {toggling.active ? "Deactivate" : "Reactivate"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
