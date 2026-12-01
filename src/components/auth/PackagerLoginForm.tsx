"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { authAPI } from "@/lib/api";
import { roleFromToken } from "@/lib/session";
import { PasswordInput } from "./password";
import { ForgotPasswordDialog } from "./ForgotPasswordDialog";

// The backend issues packager usernames as "eP" + 5 characters, and only routes a login to the
// packager path when it starts with "eP" (an email would log in as a plain user, with no shop).
const PREFIX = "eP";

export function PackagerLoginForm() {
  const { signIn } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim();
    if (!u.startsWith(PREFIX)) return toast.error(`Packager usernames start with "${PREFIX}". Branch accounts: use the Branch Shop tab.`);
    if (!password) return toast.error("Enter your password.");

    setBusy(true);
    try {
      const res = await authAPI.packagerLogin(u, password);
      if (!res.token || !res.refreshToken || !res.packager || roleFromToken(res.token) !== "Packager") {
        await authAPI.logout(res.refreshToken ?? "");
        return toast.error("This account isn't a packager account.");
      }

      signIn({
        role: "Packager",
        token: res.token,
        refreshToken: res.refreshToken,
        profile: {
          pacID: res.packager.pacID,
          shopId: res.packager.shopId,
          username: res.packager.username,
          fullNames: res.uFullnames,
          email: res.uEmail,
          phone: res.uPhone,
        },
      });
      toast.success(`Welcome, ${res.uFullnames.split(" ")[0] || "packager"}`);
      router.replace("/packager/orders");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="p-user">Packager username</Label>
          <Input id="p-user" autoComplete="username" placeholder="eP…" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="p-pass">Password</Label>
            <button type="button" onClick={() => setForgotOpen(true)} className="text-xs text-green-700 hover:underline">
              Forgot password?
            </button>
          </div>
          <PasswordInput id="p-pass" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" disabled={busy} className="w-full bg-green-600 hover:bg-green-700">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </Button>
      </form>

      <ForgotPasswordDialog
        open={forgotOpen}
        onOpenChange={setForgotOpen}
        idLabel="Email or phone number"
        idPlaceholder="The email or phone on your packager account"
        requestCode={authAPI.forgotPackagerPassword}
        reset={authAPI.resetPackagerPassword}
      />
    </>
  );
}
