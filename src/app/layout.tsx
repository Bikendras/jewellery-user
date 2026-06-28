import "./globals.css";
import { Fraunces } from "next/font/google";
import { ReduxProvider } from "@/store/provider";
import { CartProvider } from "@/app/context/CartContext";
import LayoutWrapper from "./components/layout/LayoutWrapper";
import CartDrawer from "./components/cart/CartDrawer";
import ChatWidget from "./components/chat/ChatWidget";
import CapacitorInit from "./components/CapacitorInit";
import AuthHydrator from "./components/auth/AuthHydrator";
import AuthRouteGuard from "./components/auth/AuthRouteGuard";
import RealtimeNotifications from "./components/notifications/RealtimeNotifications";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: "300",
});

export const metadata = {
  viewport: "width=device-width, initial-scale=1, viewport-fit=cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable}`}>
      <body>
        <svg className="absolute w-0 h-0">
          <defs>
            <filter id="goo">
              <feGaussianBlur in="SourceGraphic" result="blur" stdDeviation="10" />

              <feColorMatrix
                in="blur"
                mode="matrix"
                values="
            1 0 0 0 0
            0 1 0 0 0
            0 0 1 0 0
            0 0 0 21 -7
          "
                result="goo"
              />

              <feBlend in="SourceGraphic" in2="goo" />
            </filter>
          </defs>
        </svg>
        <ReduxProvider>
          <AuthHydrator />
          <AuthRouteGuard />
          <RealtimeNotifications />
          <CapacitorInit />
          <CartProvider>
            <LayoutWrapper>{children}</LayoutWrapper>
            <CartDrawer />
            <ChatWidget />
          </CartProvider>
        </ReduxProvider>
      </body>
    </html>
  );
}
