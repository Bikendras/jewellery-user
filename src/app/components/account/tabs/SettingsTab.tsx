"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Eye, EyeOff, KeyRound, Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { useChangeMyPasswordMutation } from "@/features/profile/profileApi";
import { useAppSelector } from "@/hooks/useAppSelector";
import { extractApiMessage } from "@/services/baseApi";

type FieldKey = "current" | "next" | "confirm";

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const PASSWORD_RULE_TEXT =
  "Use at least 8 characters, mixing upper, lower, numbers and symbols.";

type PasswordStrength = {
  score: number;
  label: string;
  tone: "weak" | "fair" | "good" | "strong";
};

function evaluateStrength(value: string): PasswordStrength {
  if (!value) return { score: 0, label: "Enter a password", tone: "weak" };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value)) score += 1;
  if (/[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  if (score <= 1) return { score: 1, label: "Weak", tone: "weak" };
  if (score === 2) return { score: 2, label: "Fair", tone: "fair" };
  if (score === 3) return { score: 3, label: "Good", tone: "good" };
  return { score: 4, label: "Strong", tone: "strong" };
}

const STRENGTH_BAR: Record<PasswordStrength["tone"], string> = {
  weak: "bg-red-500/80",
  fair: "bg-amber-500/80",
  good: "bg-emerald-500/80",
  strong: "bg-emerald-600",
};

const STRENGTH_TEXT: Record<PasswordStrength["tone"], string> = {
  weak: "text-red-500",
  fair: "text-amber-600",
  good: "text-emerald-600",
  strong: "text-emerald-700",
};

export default function SettingsTab() {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const [changePassword, { isLoading }] = useChangeMyPasswordMutation();

  const [values, setValues] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [visible, setVisible] = useState<Record<FieldKey, boolean>>({
    current: false,
    next: false,
    confirm: false,
  });
  const [formError, setFormError] = useState<string | null>(null);

  const strength = evaluateStrength(values.next);
  const mismatch =
    values.confirm.length > 0 && values.confirm !== values.next;
  const nextInvalid =
    values.next.length > 0 && !PASSWORD_REGEX.test(values.next);

  const handleChange = (key: FieldKey) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((prev) => ({ ...prev, [key]: e.target.value }));
    if (formError) setFormError(null);
  };

  const toggleVisible = (key: FieldKey) =>
    setVisible((prev) => ({ ...prev, [key]: !prev[key] }));

  const resetForm = () => {
    setValues({ current: "", next: "", confirm: "" });
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    setFormError(null);

    if (!values.current || !values.next || !values.confirm) {
      setFormError("Please fill out all password fields.");
      return;
    }
    if (!PASSWORD_REGEX.test(values.next)) {
      setFormError(PASSWORD_RULE_TEXT);
      return;
    }
    if (values.next === values.current) {
      setFormError("New password must be different from current password.");
      return;
    }
    if (values.next !== values.confirm) {
      setFormError("New password and confirmation do not match.");
      return;
    }

    try {
      const res = await changePassword({
        currentPassword: values.current,
        newPassword: values.next,
      }).unwrap();
      resetForm();
      toast.success(extractApiMessage(res) ?? "Password updated successfully.");
    } catch (err) {
      const message =
        extractApiMessage((err as { data?: unknown })?.data) ??
        "Could not update password. Please try again.";
      setFormError(message);
    }
  };

  if (!isAuthenticated) {
    return (
      <section className="rounded-xl bg-white border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.05)] p-8 md:p-10 text-center">
        <h2 className="heading-font text-3xl text-secondary">Sign in required</h2>
        <p className="text-text-secondary mt-3">
          Please log in to manage your account settings.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-secondary px-8 text-sm font-semibold text-white"
        >
          Login
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-8">
      {/* HERO */}
      <div className="rounded-xl bg-white border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.05)] p-6 md:p-8">
        <div className="flex gap-4 flex-row sm:items-start justify-between">
          <div>
            <p className="  tracking-[4px] text-sm text-text-secondary mb-3">
              Client Portal
            </p>
            <h2 className="heading-font text-xl md:text-2xl  text-text-primary">
              Account Settings
            </h2>
            {/* <p className="text-text-secondary mt-3 max-w-2xl leading-7">
              Manage your password and account security. Choose a unique passphrase
              you do not use anywhere else.
            </p> */}
          </div>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary ring-1 ring-secondary/20">
            <ShieldCheck size={26} strokeWidth={1.5} aria-hidden />
          </div>
        </div>
      </div>

      {/* PASSWORD CARD */}
      <div className="rounded-xl bg-white border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.05)] p-6 md:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
            <KeyRound size={20} strokeWidth={1.5} aria-hidden />
          </div>
          <div>
            <p className="text-sm font-medium   tracking-[3px] text-text-secondary">
              Security
            </p>
            <h3 className="heading-font text-lg md:text-xl text-text-primary">
              Change password
            </h3>
          </div>
        </div>

        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-secondary">
          For your safety, please confirm your current password before setting a
          new one. We recommend at least 8 characters with a mix of letters,
          numbers, and symbols.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-6 grid gap-5 sm:grid-cols-2"
          autoComplete="off"
          noValidate
        >
          <div className="sm:col-span-2">
            <PasswordField
              id="current-password"
              label="Current password"
              value={values.current}
              onChange={handleChange("current")}
              visible={visible.current}
              onToggleVisible={() => toggleVisible("current")}
              autoComplete="current-password"
              disabled={isLoading}
            />
          </div>

          <div>
            <PasswordField
              id="new-password"
              label="New password"
              value={values.next}
              onChange={handleChange("next")}
              visible={visible.next}
              onToggleVisible={() => toggleVisible("next")}
              autoComplete="new-password"
              disabled={isLoading}
              invalid={nextInvalid}
            />
            {values.next ? (
              <div className="mt-3" aria-live="polite">
                <div className="flex h-1.5 gap-1 overflow-hidden rounded-full bg-black/[0.06]">
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className={[
                        "flex-1 rounded-full transition-colors",
                        i < strength.score ? STRENGTH_BAR[strength.tone] : "bg-transparent",
                      ].join(" ")}
                    />
                  ))}
                </div>
                <p className={`mt-1.5 text-xs font-semibold ${STRENGTH_TEXT[strength.tone]}`}>
                  Strength: {strength.label}
                </p>
              </div>
            ) : null}
            <p
              className={[
                "mt-2 text-xs leading-relaxed",
                nextInvalid ? "text-red-500" : "text-text-secondary",
              ].join(" ")}
            >
              {PASSWORD_RULE_TEXT}
            </p>
          </div>

          <div>
            <PasswordField
              id="confirm-password"
              label="Confirm new password"
              value={values.confirm}
              onChange={handleChange("confirm")}
              visible={visible.confirm}
              onToggleVisible={() => toggleVisible("confirm")}
              autoComplete="new-password"
              disabled={isLoading}
              invalid={mismatch}
            />
            {mismatch ? (
              <p className="mt-2 text-xs font-medium text-red-500">
                Passwords don&apos;t match yet.
              </p>
            ) : null}
          </div>

          {formError ? (
            <div className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {formError}
            </div>
          ) : null}

          <div className="sm:col-span-2 flex flex-row gap-3 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={resetForm}
              disabled={isLoading}
              className="inline-flex h-12 shrink-0 sm:flex-none items-center justify-center rounded-xl border border-secondary/20 bg-main-background px-4 text-sm font-semibold text-text-primary transition hover:bg-black/[0.04] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="btn-hover bg-secondary text-white inline-flex h-12 flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl   px-4 sm:px-7 text-sm sm:text-sm text-[13px] font-semibold   btn-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" size={18} aria-hidden />
                  Updating…
                </>
              ) : (
                <>
                  <Lock size={18} aria-hidden />
                  Update Password
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

/* ============== Password input ============== */
function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggleVisible,
  autoComplete,
  disabled,
  invalid,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  visible: boolean;
  onToggleVisible: () => void;
  autoComplete?: string;
  disabled?: boolean;
  invalid?: boolean;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold   tracking-[3px] text-text-secondary"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          className={[
            "h-12 w-full rounded-xl border bg-main-background pl-4 pr-12 text-sm text-text-primary outline-none transition placeholder:text-text-secondary/70 focus:border-secondary",
            invalid ? "border-red-300 focus:border-red-400" : "border-secondary/10",
            disabled ? "opacity-60" : "",
          ].join(" ")}
          placeholder="••••••••"
        />
        <button
          type="button"
          onClick={onToggleVisible}
          disabled={disabled}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-text-secondary transition hover:bg-black/[0.04] disabled:opacity-50"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}
