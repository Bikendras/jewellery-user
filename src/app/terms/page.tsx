import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Review the terms and conditions governing the use of our website and services.",
};

export default function TermsPage() {
  return (
    <main className="min-h-[calc(100vh-var(--navbar-height))] bg-[#f8f7f5]">
      <div className="mx-auto max-w-4xl px-4 py-12 md:py-20">
        <p className="text-xs font-medium uppercase tracking-[0.35em] text-secondary">
          Legal
        </p>
        <h1 className="heading-font mt-3 text-4xl font-light text-text-primary md:text-5xl">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-text-secondary">Last updated: June 2, 2026</p>

        <div className="mt-10 space-y-8 text-base leading-relaxed text-text-secondary">
          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">1. Acceptance of Terms</h2>
            <p>
              By accessing or using our website and services, you agree to be bound by these Terms of Service.
              If you do not agree with any part of these terms, you may not use our website or services.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">2. Products and Pricing</h2>
            <p>
              All product descriptions, images, and pricing are subject to change without notice. We reserve the
              right to modify or discontinue any product at any time. Prices are listed in the applicable currency
              and do not include taxes or shipping costs unless stated otherwise.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">3. Orders and Payment</h2>
            <p>
              By placing an order, you agree to provide accurate and complete information. We reserve the right to
              refuse or cancel any order at our discretion. Payment must be received in full before your order is
              processed and shipped.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">4. Shipping and Returns</h2>
            <p>
              Shipping times and costs are estimated and may vary. Our return policy allows for returns within 14
              days of receipt, subject to our Return &amp; Exchange policy. Items must be unworn and in original
              condition.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">5. Intellectual Property</h2>
            <p>
              All content on this website, including text, images, logos, and designs, is the property of
              Jewellery and is protected by applicable intellectual property laws. You may not reproduce,
              distribute, or create derivative works without our express written consent.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">6. Limitation of Liability</h2>
            <p>
              Jewellery shall not be liable for any indirect, incidental, special, or consequential damages
              arising out of or in connection with the use of our website or products, to the fullest extent
              permitted by law.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">7. Governing Law</h2>
            <p>
              These Terms of Service shall be governed by and construed in accordance with the laws of the
              jurisdiction in which Jewellery operates, without regard to its conflict of law provisions.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">8. Contact</h2>
            <p>
              For questions about these Terms of Service, please contact us at{" "}
              <a href="mailto:support@jewellery.com" className="text-secondary underline">
                support@jewellery.com
              </a>.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
