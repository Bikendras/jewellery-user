"use client";

import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  useResetPasswordMutation,
  useVerifyResetTokenQuery,
} from "@/features/auth/authApi";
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

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const resetToken = searchParams.get("reset_token")?.trim() ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPasswordVisible, setNewPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [resetPassword, { isLoading: isResetting }] = useResetPasswordMutation();

  const {
    isLoading: isVerifying,
    isError: isTokenInvalid,
    error: verifyError,
  } = useVerifyResetTokenQuery(
    { reset_token: resetToken },
    { skip: !resetToken }
  );

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!resetToken) {
      setError("Invalid or missing reset link. Please request a new one.");
      return;
    }

    if (!password || !confirmPassword) return;
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      await resetPassword({ reset_token: resetToken, password }).unwrap();
      setSubmitted(true);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (!resetToken) {
    return (
      <>
        <h2 className="heading-font text-4xl text-secondary font-light mb-3">Reset Password</h2>
        <p className="text-text-secondary text-base mb-12">
          This reset link is invalid or has expired.
        </p>
        <div className="space-y-8">
          <Link
            href="/forgot-password"
            className="block w-full h-14 bg-secondary text-white tracking-[2px]   text-center leading-[56px] btn-hover"
          >
            Request New Link
          </Link>
          <p className="text-center text-sm text-text-secondary pt-2">
            <Link href="/login" className="text-secondary font-medium">
              Back to Sign In
            </Link>
          </p>
        </div>
      </>
    );
  }

  if (isVerifying) {
    return <Loader text="Verifying your reset link..." />;
  }

  if (isTokenInvalid) {
    return (
      <>
        <h2 className="heading-font text-4xl text-secondary font-light mb-3">Reset Password</h2>
        <p className="text-text-secondary text-base mb-12">
          {getErrorMessage(verifyError)}
        </p>
        <div className="space-y-8">
          <Link
            href="/forgot-password"
            className="block w-full h-14 bg-secondary text-white tracking-[2px]   text-center leading-[56px] btn-hover"
          >
            Request New Link
          </Link>
          <p className="text-center text-sm text-text-secondary pt-2">
            <Link href="/login" className="text-secondary font-medium">
              Back to Sign In
            </Link>
          </p>
        </div>
      </>
    );
  }

  if (submitted) {
    return (
      <>
        <h2 className="heading-font text-4xl text-secondary font-light mb-3">Password Reset</h2>
        <p className="text-text-secondary text-base mb-12">
          Your password has been successfully reset.
        </p>
        <div className="space-y-8">
          <div className="bg-secondary/5 border border-secondary/20 rounded-sm px-6 py-5">
            <p className="text-sm text-text-secondary leading-relaxed">
              You can now sign in with your new password.
            </p>
          </div>
          <Link
            href="/login"
            className="block w-full h-14 bg-secondary text-white tracking-[2px]   text-center leading-[56px] btn-hover"
          >
            Sign In
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      {isResetting && <Loader text="Resetting your password..." />}

      <h2 className="heading-font text-4xl text-secondary font-light mb-3">Reset Password</h2>
      <p className="text-text-secondary text-base mb-12">
        Enter your new password below.
      </p>

      <form className="space-y-8" autoComplete="off" onSubmit={(e) => void onSubmit(e)}>
        <div className="relative">
          <input
            type={newPasswordVisible ? "text" : "password"}
            placeholder="New Password"
            autoComplete="new-password"
            className="w-full border-b border-secondary/20 bg-transparent py-4 pr-11 outline-none rounded-xl"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setNewPasswordVisible((v) => !v)}
            aria-label={newPasswordVisible ? "Hide new password" : "Show new password"}
            className="absolute right-0 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center text-text-secondary hover:text-secondary cursor-pointer rounded-xl"
          >
            {newPasswordVisible ? (
              <EyeOff size={20} strokeWidth={1.75} />
            ) : (
              <Eye size={20} strokeWidth={1.75} />
            )}
          </button>
        </div>

        <div className="relative">
          <input
            type={confirmPasswordVisible ? "text" : "password"}
            placeholder="Confirm New Password"
            autoComplete="new-password"
            className="w-full border-b border-secondary/20 bg-transparent py-4 pr-11 outline-none rounded-xl"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setConfirmPasswordVisible((v) => !v)}
            aria-label={confirmPasswordVisible ? "Hide confirm password" : "Show confirm password"}
            className="absolute right-0 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center text-text-secondary hover:text-secondary cursor-pointer rounded-xl"
          >
            {confirmPasswordVisible ? (
              <EyeOff size={20} strokeWidth={1.75} />
            ) : (
              <Eye size={20} strokeWidth={1.75} />
            )}
          </button>
        </div>

        {error && (
          <p className="text-red-500 text-sm -mt-4">{error}</p>
        )}

        <button
          type="submit"
          disabled={isResetting || !password || !confirmPassword}
          className="w-full h-14 bg-secondary text-white tracking-[2px]   mt-4 cursor-pointer btn-hover rounded-xl disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isResetting ? "Resetting..." : "Reset Password"}
        </button>

        <p className="text-center text-sm text-text-secondary pt-2">
          <Link href="/login" className="text-secondary font-medium">
            Back to Sign In
          </Link>
        </p>
      </form>
    </>
  );
}
