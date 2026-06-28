import { ShieldCheck, Headphones } from "lucide-react";

export default function TrustBadges() {
  return (
    <div className="mt-8 space-y-6">
      {/* Secure Transaction */}
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0">
          <ShieldCheck
            size={18}
            strokeWidth={1.8}
            className="text-secondary"
          />
        </div>

        <div>
          <h4 className="text-xs tracking-[2px]   text-secondary font-medium">
            Secure Transaction
          </h4>

          <p className="text-sm text-text-secondary leading-6 mt-1 max-w-sm">
            Your data is encrypted with bank-level security.
            
          </p>
        </div>
      </div>

      {/* Concierge Service */}
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0">
          <Headphones
            size={18}
            strokeWidth={1.8}
            className="text-secondary"
          />
        </div>

        <div>
          <h4 className="text-xs tracking-[2px]   text-secondary font-medium">
            Concierge Service
          </h4>

          <p className="text-sm text-text-secondary leading-6 mt-1 max-w-sm">
            Questions about your order? Our atelier
            specialists are available 24/7 at
            +1 800-ATELIER.
          </p>
        </div>
      </div>
    </div>
  );
}