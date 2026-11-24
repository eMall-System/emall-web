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

interface ReasonDialogProps {
  open: boolean;
  title: string;
  description: string;
  label: string;
  placeholder?: string;
  confirmLabel: string;
  confirmClassName?: string;
  /** When true the text must be at least minLength characters; otherwise it may be left empty. */
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  busy?: boolean;
  onConfirm: (text: string) => void;
  onCancel: () => void;
}

// Shared confirm-with-text dialog: reject reason (optional), request-more-info message (required).
export default function ReasonDialog({
  open,
  title,
  description,
  label,
  placeholder,
  confirmLabel,
  confirmClassName,
  required = false,
  minLength = 5,
  maxLength = 2000,
  busy = false,
  onConfirm,
  onCancel,
}: ReasonDialogProps) {
  const [text, setText] = useState('');

  useEffect(() => {
    if (open) setText('');
  }, [open]);

  const trimmed = text.trim();
  const tooShort = required && trimmed.length < minLength;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader>
          <DialogTitle className="text-gray-900">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="reason-text">
            {label}
            {!required && <span className="text-gray-400 font-normal"> (optional)</span>}
          </Label>
          <Textarea
            id="reason-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            maxLength={maxLength}
            rows={5}
            disabled={busy}
          />
          <p className="text-xs text-gray-400 text-right">
            {text.length}/{maxLength}
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={busy} className="border-gray-300 text-gray-700">
            Cancel
          </Button>
          <Button onClick={() => onConfirm(trimmed)} disabled={busy || tooShort} className={confirmClassName}>
            {busy ? 'Sending...' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
