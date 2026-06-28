import type { Metadata } from "next";
import ContactSection from "../components/contact/ContactSection";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Reach out to our team for questions, feedback, or support.",
};

export default function ContactPage() {
  return (
    <main className="min-h-[calc(100vh-var(--navbar-height))] bg-[#f8f7f5]">
      <ContactSection />
    </main>
  );
}
