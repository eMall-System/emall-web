"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError, authAPI } from "@/lib/api";
import { roleFromToken } from "@/lib/session";
import { ChangePasswordForm, PasswordInput } from "./password";
import { ForgotPasswordDialog } from "./ForgotPasswordDialog";

const PREFIX = "eBS";

type Step = { kind: "credentials" } | { kind: "otp"; username: string; password: string } | { kind: "temp"; username: string; password: string; refreshToken: string };

export function BranchLoginForm() {
  const { signIn } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "credentials" });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const backToCredentials = (msg?: string) => {
    setStep({ kind: "credentials" });
    setOtp("");
    setPassword("");
    if (msg) toast.info(msg);
  };

  const submitCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim();
    if (!u.startsWith(PREFIX)) return toast.error(`Branch usernames start with "${PREFIX}". Packagers: use the Packager tab.`);
    if (!password) return toast.error("Enter your password.");

    setBusy(true);
    try {
      const res = await authAPI.branchLogin(u, password);
      if (res.statusCode !== 202) throw new ApiError(res.message || "Login failed.");
      setStep({ kind: "otp", username: u, password });
      setOtp("");
      toast.info(res.message || "We emailed you a 6-digit code.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step.kind !== "otp") return;
    if (!/^\d{6}$/.test(otp)) return toast.error("Enter the 6-digit code from your email.");

    setBusy(true);
    try {
      const res = await authAPI.verifyBranchOtp(step.username, otp);
      if (!res.token || !res.refreshToken || !res.shop_ID || roleFromToken(res.token) !== "Branch Shop") {
        // A retail (eRS) account would pass OTP too; this app is for branch accounts only.
        await authAPI.logout(res.refreshToken ?? "");
        return backToCredentials("This account isn't a branch account.");
      }

      if (res.isTempPassword) {
        // Not signed in yet: the password must be changed first (which ends this session anyway).
        setStep({ kind: "temp", username: step.username, password: step.password, refreshToken: res.refreshToken });
        return;
      }

      signIn({
        role: "Branch Shop",
        token: res.token,
        refreshToken: res.refreshToken,
        profile: { shopId: res.shop_ID, shopName: res.shopName, username: res.username, email: res.email },
      });
      toast.success(`Welcome, ${res.shopName}`);
      router.replace("/branch");
    } catch (err) {
      const status = err instanceof ApiError ? err.status : undefined;
      if (status === 429) backToCredentials(err instanceof Error ? err.message : undefined); // OTP expired / too many tries
      else toast.error(err instanceof Error ? err.message : "Could not verify the code.");
      setOtp("");
    } finally {
      setBusy(false);
    }
  };

  if (step.kind === "temp") {
    return (
      <div className="space-y-4">
        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          You signed in with a temporary password. Choose your own password to continue.
        </div>
        <ChangePasswordForm
          knownCurrent={step.password}
          submitLabel="Set new password"
          submit={(cur, next) => authAPI.changeBranchPassword(step.username, cur, next)}
          onDone={() => {
            void authAPI.logout(step.refreshToken);
            setUsername(step.username);
            backToCredentials("Password changed. Sign in with your new password.");
          }}
        />
      </div>
    );
  }

  if (step.kind === "otp") {
    return (
      <form onSubmit={submitOtp} className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg bg-green-50 p-3 text-sm text-green-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            We emailed a 6-digit code to the address registered for <b>{step.username}</b>. It expires in a few minutes.
          </span>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="otp">Verification code</Label>
          <Input
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            className="text-center text-lg tracking-[0.5em]"
          />
        </div>
        <Button type="submit" disabled={busy} className="w-full bg-green-600 hover:bg-green-700">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Verify and sign in
        </Button>
        <button type="button" onClick={() => backToCredentials()} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-3.5 w-3.5" /> Use a different account
        </button>
      </form>
    );
  }

  return (
    <>
      <form onSubmit={submitCredentials} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="b-user">Branch username</Label>
          <Input id="b-user" autoComplete="username" placeholder="eBS…" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="b-pass">Password</Label>
            <button type="button" onClick={() => setForgotOpen(true)} className="text-xs text-green-700 hover:underline">
              Forgot password?
            </button>
          </div>
          <PasswordInput id="b-pass" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" disabled={busy} className="w-full bg-green-600 hover:bg-green-700">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Continue
        </Button>
      </form>

      <ForgotPasswordDialog
        open={forgotOpen}
        onOpenChange={setForgotOpen}
        idLabel="Branch username"
        idPlaceholder="eBS…"
        validateId={(id) => (id.startsWith(PREFIX) ? null : `Branch usernames start with "${PREFIX}".`)}
        requestCode={authAPI.forgotBranchPassword}
        reset={authAPI.resetBranchPassword}
      />
    </>
  );
}
