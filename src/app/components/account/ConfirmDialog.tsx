"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Loader2 } from "lucide-react";

type Props = {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
};

export default function ConfirmDialog({
  open,
  title = "Are you sure?",
  message,
  confirmLabel = "OK",
  cancelLabel = "Cancel",
  busy = false,
  onConfirm,
  onClose,
}: Props) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setVisible(true);
      setClosing(false);
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }

    if (!open && visible) {
      setClosing(true);
      const t = window.setTimeout(() => {
        setVisible(false);
        setClosing(false);
      }, 200);
      return () => window.clearTimeout(t);
    }
  }, [open, visible]);

  if (!visible) return null;

  const handleClose = () => {
    if (busy) return;
    onClose();
  };

  const handleConfirm = () => {
    if (busy) return;
    void onConfirm();
  };

  return createPortal(
    <div
      data-lenis-prevent
      role="presentation"
      className={`fixed inset-0 z-[1000] flex items-center justify-center px-4 ${
        closing
          ? "animate-[fadeOut_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
          : "animate-[fadeIn_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
      }`}
      style={{
        background: closing ? "rgba(0,0,0,0)" : "rgba(0,0,0,0.45)",
        backdropFilter: "blur(4px)",
      }}
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        className={`w-full max-w-[420px] rounded-2xl bg-white shadow-[0_24px_60px_rgba(0,0,0,0.18)] ${
          closing
            ? "animate-[blowUpModalTwo_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
            : "animate-[blowUpModal_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4 px-6 pt-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-500 ring-1 ring-amber-200/80">
            <AlertTriangle size={22} strokeWidth={2.2} aria-hidden />
          </div>
          <div className="min-w-0 pt-0.5">
            <h2 id="confirm-dialog-title" className="text-base font-semibold text-text-primary">
              {title}
            </h2>
            <p id="confirm-dialog-message" className="mt-2 text-sm leading-relaxed text-text-secondary">
              {message}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 px-6 py-5">
          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            className="h-10 min-w-[88px] rounded-xl border border-secondary/25 bg-white px-4 text-sm font-medium text-text-primary transition hover:border-secondary/40 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy}
            className="inline-flex h-10 min-w-[88px] items-center justify-center gap-2 rounded-xl bg-secondary px-4 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
