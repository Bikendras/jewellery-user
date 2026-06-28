"use client";

import Link from "next/link";
import { useState } from "react";
import { useForgotPasswordMutation } from "@/features/auth/authApi";
import Loader from "../ui/Loader";

function getErrorMessage(error: unknown): string {
  if (!error || typeof error !== "object") return "Something went wrong. Please try again.";
  const data = (error as { data?: unknown }).data;
  if (typeof data === "string" && data.trim()) return data;
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  }
  return "Something went wrong. Please try again.";
}

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) return;

    setError("");
    try {
      await forgotPassword({ email: trimmedEmail }).unwrap();
      setSubmittedEmail(trimmedEmail);
      setSubmitted(true);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (submitted) {
    return (
      <>
        <h2 className="heading-font text-4xl text-secondary font-light mb-3">Check Your Email</h2>
        <p className="text-text-secondary text-base mb-12">
          We have sent password reset instructions to{" "}
          <strong className="text-text-primary">{submittedEmail}</strong>
        </p>
        <div className="space-y-8">
          <div className="bg-secondary/5 border border-secondary/20 rounded-sm px-6 py-5">
            <p className="text-sm text-text-secondary leading-relaxed">
              Didn&apos;t receive the email? Check your spam folder or try again with a different email address.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setEmail("");
              setSubmittedEmail("");
              setError("");
            }}
            className="w-full h-14 bg-secondary text-white tracking-[2px]   cursor-pointer btn-hover rounded-xl"
          >
            Try Again
          </button>
          <p className="text-center text-sm text-text-secondary pt-2">
            <Link href="/login" className="text-secondary font-medium">
              Back to Sign In
            </Link>
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      {isLoading && <Loader text="Sending reset link..." />}

      <h2 className="heading-font text-4xl text-secondary font-light mb-3">Forgot Password</h2>
      <p className="text-text-secondary text-base mb-12">
        Enter your email address and we&apos;ll send you a link to reset your password.
      </p>

      <form className="space-y-8" autoComplete="off" onSubmit={(e) => void onSubmit(e)}>
        <input
          type="email"
          placeholder="Email Address"
          autoComplete="off"
          className="w-full border-b border-secondary/20 bg-transparent py-4 outline-none rounded-xl"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError("");
          }}
        />

        {error && (
          <p className="text-red-500 text-sm -mt-4">{error}</p>
        )}

        <button
          type="submit"
          disabled={isLoading || !email.trim()}
          className="w-full h-14 bg-secondary text-white tracking-[2px]   mt-4 cursor-pointer btn-hover rounded-xl disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? "Sending..." : "Send Reset Link"}
        </button>

        <p className="text-center text-sm text-text-secondary pt-2">
          Remember your password?{" "}
          <Link href="/login" className="text-secondary font-medium">
            Sign In
          </Link>
        </p>
      </form>
    </>
  );
}
