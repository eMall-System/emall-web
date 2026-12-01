"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput, checkNewPassword } from "./password";

/** Two-step reset: request an emailed code, then submit code + new password. */
export function ForgotPasswordDialog({
  open,
  onOpenChange,
  idLabel,
  idPlaceholder,
  validateId,
  requestCode,
  reset,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  idLabel: string;
  idPlaceholder?: string;
  validateId?: (id: string) => string | null;
  requestCode: (id: string) => Promise<{ message: string }>;
  reset: (id: string, otp: string, newPass: string) => Promise<unknown>;
}) {
  const [step, setStep] = useState<"request" | "reset">("request");
  const [id, setId] = useState("");
  const [otp, setOtp] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setStep("request");
      setOtp("");
      setNext("");
      setConfirm("");
    }
  };

  const onRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = id.trim();
    const problem = !value ? `Enter your ${idLabel.toLowerCase()}.` : validateId?.(value);
    if (problem) return toast.error(problem);
    setBusy(true);
    try {
      const res = await requestCode(value);
      toast.info(res.message || "If the account exists, a code has been emailed.");
      setStep("reset");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send a code.");
    } finally {
      setBusy(false);
    }
  };

  const onReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) return toast.error("Enter the 6-digit code from your email.");
    const problem = checkNewPassword(next, confirm);
    if (problem) return toast.error(problem);
    setBusy(true);
    try {
      await reset(id.trim(), otp, next);
      toast.success("Password reset. You can sign in now.");
      close(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reset the password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
          <DialogDescription>
            {step === "request" ? "We'll email a 6-digit code to the address on the account." : "Enter the code from your email and choose a new password."}
          </DialogDescription>
        </DialogHeader>

        {step === "request" ? (
          <form onSubmit={onRequest} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fp-id">{idLabel}</Label>
              <Input id="fp-id" placeholder={idPlaceholder} value={id} onChange={(e) => setId(e.target.value)} autoFocus />
            </div>
            <Button type="submit" disabled={busy} className="w-full bg-green-600 hover:bg-green-700">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Send code
            </Button>
          </form>
        ) : (
          <form onSubmit={onReset} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fp-otp">Code</Label>
              <Input
                id="fp-otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fp-new">New password</Label>
              <PasswordInput id="fp-new" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fp-confirm">Confirm new password</Label>
              <PasswordInput id="fp-confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <Button type="submit" disabled={busy} className="w-full bg-green-600 hover:bg-green-700">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Reset password
            </Button>
            <button type="button" onClick={() => setStep("request")} className="text-sm text-gray-500 hover:text-gray-800">
              Didn&apos;t get a code? Send again
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
