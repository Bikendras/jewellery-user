import AccountWrapper from "../components/account/AccountWrapper";
import { Suspense } from "react";

export default function AccountPage() {
  return (
    <main className="min-h-screen bg-background text-text-primary">
      <Suspense fallback={null}>
        <AccountWrapper />
      </Suspense>
    </main>
  );
}