"use client";

type PolicySectionRow = {
  title: string;
  body: string;
};

const POLICY_SECTIONS: PolicySectionRow[] = [
  {
    title: "Eligibility",
    body: "Return and exchange requests are accepted only for orders that have been marked delivered. Requests must usually be raised within 7 days of delivery unless a different window is shown at checkout or on your order confirmation.",
  },
  {
    title: "How to request",
    body: "Use Returns & Exchanges -> New request, choose your delivered order, select only the product lines you wish to return, and share an accurate reason. Our team reviews every request; you will receive email and app notifications when the status changes.",
  },
  {
    title: "Inspection & timelines",
    body: "Approved returns may require pickup or self-shipment as instructed. Items are inspected for authenticity, completeness, and condition. Timelines depend on logistics and payment partners; we will keep you updated at each step.",
  },
  {
    title: "Refunds",
    body: "When a return is completed and a refund is approved, the amount is processed to your original payment method where possible. For cash on delivery or exceptional cases, our concierge will coordinate the next step with you.",
  },
  {
    title: "Items we may not accept",
    body: "We may decline returns that show wear beyond normal inspection, missing certificates or packaging where supplied, or items that were customised or altered at your request. Final eligibility follows our team's assessment and applicable law.",
  },
  {
    title: "Need help?",
    body: "If anything is unclear, contact our concierge before shipping anything back. We are here to help you complete the process smoothly.",
  },
];

type RefundPolicyContentProps = {
  fullWidth?: boolean;
};

export default function RefundPolicyContent({ fullWidth = false }: RefundPolicyContentProps) {
  return (
    <div
      className={[
        "space-y-6 rounded-xl border border-secondary/20 bg-white p-6 shadow-[0_10px_30px_rgba(181,157,120,0.04)] md:p-8",
        fullWidth ? "w-full" : "mx-auto max-w-2xl",
      ].join(" ")}
    >
      {POLICY_SECTIONS.map((section) => (
        <section key={section.title}>
          <h3 className="text-sm font-bold tracking-[0.14em] text-secondary">{section.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-text-secondary">{section.body}</p>
        </section>
      ))}
    </div>
  );
}
