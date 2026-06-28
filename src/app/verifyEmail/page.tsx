"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { env } from "@/config/env";

type VerifyEmailResponse = {
  messagge?: string;
  error?: boolean;
};

type Status = "loading" | "success" | "error";

function VerifyEmailContent() {
  const sp = useSearchParams();
  const token = useMemo(() => (sp.get("token") ?? "").trim(), [sp]);
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!token) {
        setStatus("error");
        setMessage("Invalid verification link.");
        return;
      }
      try {
        const res = await axios.post<VerifyEmailResponse>(
          `${env.apiUrl}/users/verifyEmail`,
          { token },
          { withCredentials: true, headers: { "Cache-Control": "no-store" } },
        );
        const data = res.data ?? {};
        const ok = data.error === false;
        if (cancelled) return;
        setStatus(ok ? "success" : "error");
        setMessage(data.messagge || (ok ? "Email verified successfully." : "Verification failed."));
      } catch {
        if (cancelled) return;
        setStatus("error");
        setMessage("Unable to verify email right now. Please try again.");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <main className="min-h-screen bg-main-background px-4 py-16 text-text-primary">
      <div className="mx-auto max-w-lg rounded-3xl border border-[var(--color-border)] bg-white p-6 shadow-[0_25px_70px_rgba(0,0,0,.06)] sm:p-10">
        <p className="  tracking-[4px] text-sm text-text-secondary">Aurelia</p>

        <h1 className="heading-font mt-3 text-3xl text-secondary sm:text-4xl">Verify email</h1>
        <p className="mt-2 text-sm text-[var(--color-muted-text)]">
          Confirming your email address for your private account.
        </p>

        <div className="mt-8 rounded-xl border border-[var(--color-border)] bg-[#fffaf3] p-5">
          {status === "loading" ? (
            <div className="flex items-center gap-3 text-sm text-[var(--color-text)]">
              <Loader2 className="h-5 w-5 animate-spin text-secondary" />
              Verifying…
            </div>
          ) : status === "success" ? (
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 text-emerald-600" />
              <div>
                <p className="font-semibold text-[var(--color-text)]">Verified</p>
                <p className="mt-1 text-sm text-[var(--color-muted-text)]">{message}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <XCircle className="mt-0.5 h-6 w-6 text-red-500" />
              <div>
                <p className="font-semibold text-[var(--color-text)]">Verification failed</p>
                <p className="mt-1 text-sm text-[var(--color-muted-text)]">{message}</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/login"
            className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-secondary px-5 text-sm font-semibold text-white btn-hover"
          >
            Go to login
          </Link>
          <Link
            href="/"
            className="inline-flex h-12 flex-1 items-center justify-center rounded-xl border border-[var(--color-border)] bg-white px-5 text-sm font-semibold text-[var(--color-text)] hover:bg-stone-50"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function VerifyEmailIndexPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-main-background px-4 py-16 text-text-primary">
          <div className="mx-auto max-w-lg rounded-3xl border border-[var(--color-border)] bg-white p-6 shadow-[0_25px_70px_rgba(0,0,0,.06)] sm:p-10">
            <p className="text-sm text-[var(--color-muted-text)]">Loading…</p>
          </div>
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}

