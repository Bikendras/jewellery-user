import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Our privacy policy outlines how we collect, use, and protect your personal information.",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-[calc(100vh-var(--navbar-height))] bg-[#f8f7f5]">
      <div className="mx-auto max-w-4xl px-4 py-12 md:py-20">
        <p className="text-xs font-medium uppercase tracking-[0.35em] text-secondary">
          Privacy
        </p>
        <h1 className="heading-font mt-3 text-4xl font-light text-text-primary md:text-5xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-text-secondary">Last updated: June 2, 2026</p>

        <div className="mt-10 space-y-8 text-base leading-relaxed text-text-secondary">
          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">1. Information We Collect</h2>
            <p>
              We collect information you provide directly to us, such as when you create an account, make a purchase,
              or contact our customer support team. This may include your name, email address, phone number, shipping
              address, and payment information.
            </p>
            <p className="mt-4">
              We also automatically collect certain information when you visit our website, including your IP address,
              browser type, device information, and browsing behavior through cookies and similar technologies.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">2. How We Use Your Information</h2>
            <p>
              We use the information we collect to process your orders, communicate with you about your purchases,
              provide customer support, improve our products and services, and send you marketing communications
              (with your consent where required).
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">3. Information Sharing</h2>
            <p>
              We do not sell your personal information to third parties. We may share your information with trusted
              service providers who assist us in operating our website, processing payments, fulfilling orders, and
              delivering marketing communications, subject to strict confidentiality agreements.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">4. Data Security</h2>
            <p>
              We implement industry-standard security measures to protect your personal information from unauthorized
              access, alteration, disclosure, or destruction. This includes encryption of payment data and secure
              server infrastructure.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">5. Your Rights</h2>
            <p>
              You have the right to access, update, or delete your personal information at any time. You may also
              opt out of marketing communications by adjusting your account preferences or contacting us directly.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">6. Cookies</h2>
            <p>
              We use cookies and similar tracking technologies to enhance your browsing experience, analyze site
              traffic, and understand where our visitors come from. You can control cookie preferences through
              your browser settings.
            </p>
          </section>

          <section>
            <h2 className="heading-font text-xl font-light text-text-primary mb-3">7. Contact Us</h2>
            <p>
              If you have any questions about this Privacy Policy, please contact us at{" "}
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
