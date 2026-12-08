'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { REGISTRATION_FIELDS, RegistrationField, ShopKind } from '@/lib/authTypes';

const MIN_LENGTH = 5;
const MAX_LENGTH = 2000;

interface RequestInfoDialogProps {
  open: boolean;
  kind: ShopKind;
  shopName: string;
  email: string;
  busy?: boolean;
  onConfirm: (message: string, fields: RegistrationField[]) => void;
  onCancel: () => void;
}

// Request More Info: the admin explains what's wrong and ticks what the applicant may change.
// The applicant gets an email with a single-use link (valid 7 days) to update only those details.
export default function RequestInfoDialog({
  open,
  kind,
  shopName,
  email,
  busy = false,
  onConfirm,
  onCancel,
}: RequestInfoDialogProps) {
  const [text, setText] = useState('');
  const [fields, setFields] = useState<RegistrationField[]>([]);

  useEffect(() => {
    if (open) {
      setText('');
      setFields([]);
    }
  }, [open]);

  const options = REGISTRATION_FIELDS[kind];
  const trimmed = text.trim();
  const valid = trimmed.length >= MIN_LENGTH && fields.length > 0;

  const toggle = (field: RegistrationField) =>
    setFields((current) => (current.includes(field) ? current.filter((f) => f !== field) : [...current, field]));

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader>
          <DialogTitle className="text-gray-900">Request more information</DialogTitle>
          <DialogDescription>
            {email} will get a link to update the details you tick below for {shopName}. The link works once and expires
            after 7 days. The registration stays pending.
          </DialogDescription>
        </DialogHeader>

        <fieldset className="space-y-2" disabled={busy}>
          <legend className="text-sm font-medium text-gray-900 mb-2">What needs to change</legend>
          <div className="grid grid-cols-2 gap-2">
            {options.map(({ field, label }) => (
              <label
                key={field}
                className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm text-gray-700 cursor-pointer hover:bg-gray-50 has-[:checked]:border-gray-900 has-[:checked]:bg-gray-50"
              >
                <input
                  type="checkbox"
                  checked={fields.includes(field)}
                  onChange={() => toggle(field)}
                  className="h-4 w-4 accent-gray-900"
                />
                {label}
              </label>
            ))}
          </div>
          <p className="text-xs text-gray-500">The email address can&apos;t be changed through the link.</p>
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="request-info-text">Message to the applicant</Label>
          <Textarea
            id="request-info-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Your CIPC certificate is blurry. Please upload a clearer copy."
            maxLength={MAX_LENGTH}
            rows={4}
            disabled={busy}
          />
          <p className="text-xs text-gray-400 text-right">
            {text.length}/{MAX_LENGTH}
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={busy} className="border-gray-300 text-gray-700">
            Cancel
          </Button>
          <Button onClick={() => onConfirm(trimmed, fields)} disabled={busy || !valid}>
            {busy ? 'Sending...' : 'Send Request'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
