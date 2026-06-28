"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Loader2, X } from "lucide-react";

export const ORDER_CANCEL_REASONS = [
  "Incorrect address / phone number",
  "Found better price elsewhere",
  "Expected shorter delivery time",
  "Ordered wrong item / variant",
  "Forgot to apply coupon",
  "No longer needed",
  "Other",
] as const;

type Props = {
  open: boolean;
  busy?: boolean;
  orderNumber?: string;
  onClose: () => void;
  onConfirm: (payload: {
    cancelReason: string;
    cancelDescription: string;
  }) => void | Promise<void>;
};

export default function CancelOrderDialog({
  open,
  busy = false,
  orderNumber,
  onClose,
  onConfirm,
}: Props) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [step, setStep] = useState<"confirm" | "reason">("confirm");
  const [selectedReason, setSelectedReason] = useState("");
  const [description, setDescription] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setVisible(true);
      setClosing(false);
      setStep("confirm");
      setSelectedReason("");
      setDescription("");
      setValidationError(null);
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

  const handleConfirmCancellation = () => {
    if (busy) return;
    const reason = selectedReason.trim();
    if (!reason) {
      setValidationError("Please select a cancellation reason.");
      return;
    }
    setValidationError(null);
    void onConfirm({
      cancelReason: reason,
      cancelDescription: description.trim(),
    });
  };

  const title =
    step === "confirm" ? "Cancel order?" : "Select a cancellation reason";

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
        aria-labelledby="cancel-order-dialog-title"
        className={`relative w-full max-w-[480px] rounded-2xl bg-white shadow-[0_24px_60px_rgba(0,0,0,0.18)] ${
          closing
            ? "animate-[blowUpModalTwo_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
            : "animate-[blowUpModal_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-secondary/10 px-5 py-4">
          {step === "reason" ? (
            <button
              type="button"
              onClick={() => {
                if (busy) return;
                setStep("confirm");
                setValidationError(null);
              }}
              disabled={busy}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-secondary/20 text-text-secondary transition hover:bg-black/5 disabled:opacity-50"
              aria-label="Back"
            >
              <ArrowLeft size={18} />
            </button>
          ) : (
            <span className="w-9" />
          )}

          <h2
            id="cancel-order-dialog-title"
            className="flex-1 text-center text-base font-semibold text-text-primary"
          >
            {title}
          </h2>

          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-secondary/20 text-text-secondary transition hover:bg-black/5 disabled:opacity-50"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {step === "confirm" ? (
          <div className="px-6 py-6">
            <div className="rounded-xl border border-amber-200/80 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
              Your entire order will be cancelled. If it has shipped, we will attempt
              to stop the shipment. For prepaid orders, our team will process your refund
              after cancellation.
            </div>
            {orderNumber ? (
              <p className="mt-4 text-sm text-text-secondary">
                Order <span className="font-medium text-text-primary">#{orderNumber}</span>
              </p>
            ) : null}
            <p className="mt-4 text-sm font-medium text-text-primary">
              Are you sure you want to proceed?
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStep("reason")}
                disabled={busy}
                className="h-11 rounded-xl border border-secondary/30 bg-white text-sm font-semibold text-secondary transition hover:border-secondary/50 disabled:opacity-50"
              >
                Yes, cancel
              </button>
              <button
                type="button"
                onClick={handleClose}
                disabled={busy}
                className="h-11 rounded-xl bg-secondary text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                Keep my order
              </button>
            </div>
          </div>
        ) : (
          <div className="max-h-[min(70vh,520px)] overflow-y-auto px-6 py-5">
            <ul className="space-y-1">
              {ORDER_CANCEL_REASONS.map((reason) => {
                const checked = selectedReason === reason;
                return (
                  <li key={reason}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl px-3 py-3 transition ${
                        checked ? "bg-secondary/5" : "hover:bg-black/[0.02]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="cancel-reason"
                        value={reason}
                        checked={checked}
                        disabled={busy}
                        onChange={() => {
                          setSelectedReason(reason);
                          setValidationError(null);
                        }}
                        className="mt-0.5 h-4 w-4 accent-secondary"
                      />
                      <span className="text-sm leading-snug text-text-primary">{reason}</span>
                    </label>
                  </li>
                );
              })}
            </ul>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={busy}
              placeholder="Describe your reason here (Optional)"
              rows={4}
              className="mt-4 w-full resize-none rounded-xl border border-secondary/15 bg-main-background/40 px-4 py-3 text-sm text-text-primary outline-none transition placeholder:text-text-secondary/70 focus:border-secondary/40 disabled:opacity-50"
            />

            {validationError ? (
              <p className="mt-3 text-sm font-medium text-red-600" role="alert">
                {validationError}
              </p>
            ) : null}

            <button
              type="button"
              onClick={handleConfirmCancellation}
              disabled={busy}
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-secondary text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {busy ? <Loader2 size={18} className="animate-spin" /> : null}
              {busy ? "Cancelling…" : "Confirm Cancellation"}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
