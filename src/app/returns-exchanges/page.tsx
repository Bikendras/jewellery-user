import Link from "next/link";
import { FileText, LogIn } from "lucide-react";
import RefundPolicyContent from "@/app/components/account/tabs/RefundPolicyContent";

export default function ReturnsExchangesPage() {
  return (
    <main className="min-h-screen bg-background text-text-primary">
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 md:py-6 py-4 space-y-6 md:space-y-8">
        <div className="rounded-xl bg-white border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.05)] p-6 md:p-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
            <div>
              <p className="tracking-[4px] text-sm text-text-secondary mb-3">After Sales</p>
              <h1 className="heading-font text-xl md:text-2xl text-text-primary">Returns & Exchanges</h1>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-text-secondary">
                Review our return and refund policy. To create and track requests, please sign in to your account.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-secondary/10 bg-white/70 p-3 md:p-4 shadow-[0_20px_50px_rgba(0,0,0,.03)]">
          <RefundPolicyContent fullWidth />
        </div>
      </section>
    </main>
  );
}
