"use client";

import { Suspense } from "react";
import AuthLayout from "../components/auth/AuthLayout";
import ResetPasswordForm from "../components/auth/ResetPasswordForm";

function ResetPasswordContent() {
  return (
    <AuthLayout>
      <ResetPasswordForm />
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthLayout>
          <h2 className="heading-font text-4xl text-secondary font-light mb-3">Reset Password</h2>
          <p className="text-text-secondary text-base mb-12">Loading...</p>
        </AuthLayout>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
