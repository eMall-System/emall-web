"use client";

import { forwardRef, useState, type ComponentProps } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const MIN_PASSWORD = 8;

export const PasswordInput = forwardRef<HTMLInputElement, ComponentProps<"input">>(function PasswordInput(props, ref) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input ref={ref} type={show ? "text" : "password"} className="pr-10" {...props} />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});

/** Returns an error message, or null when the new password is acceptable. */
export function checkNewPassword(next: string, confirm: string, current?: string) {
  if (next.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters — a few random words works well.`;
  if (next !== confirm) return "The new passwords don't match.";
  if (current !== undefined && next === current) return "Choose a password different from the current one.";
  return null;
}

/**
 * Current + new + confirm password form. `submit` performs the change and throws on failure.
 * Pass `knownCurrent` to skip asking for the current password (it was just typed at login).
 */
export function ChangePasswordForm({
  submit,
  knownCurrent,
  submitLabel = "Change password",
  onDone,
}: {
  submit: (current: string, next: string) => Promise<unknown>;
  knownCurrent?: string;
  submitLabel?: string;
  onDone: () => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cur = knownCurrent ?? current;
    const problem = (!cur && "Enter your current password.") || checkNewPassword(next, confirm, cur);
    setError(problem || null);
    if (problem) return;

    setBusy(true);
    try {
      await submit(cur, next);
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {knownCurrent === undefined && (
        <div className="space-y-1.5">
          <Label htmlFor="cp-current">Current password</Label>
          <PasswordInput id="cp-current" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="cp-new">New password</Label>
        <PasswordInput id="cp-new" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cp-confirm">Confirm new password</Label>
        <PasswordInput id="cp-confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={busy} className="w-full bg-green-600 hover:bg-green-700">
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}
