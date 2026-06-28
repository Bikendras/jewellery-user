"use client";

import {
  LayoutDashboard,
  Package,
  Heart,
  MapPin,
  Settings,
  LogOut,
  Truck,
  RotateCcw,
  ShieldCheck,
  Gem,
  CreditCard,
  Bell,
  User,
  ChevronRight,
  BadgeHelp,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useLogoutUserMutation } from "@/features/auth/authApi";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { logout as logoutAction } from "@/features/auth/authSlice";
import { baseApi } from "@/services/baseApi";
import { clearClientSession } from "@/lib/clientSession";

type Props = {
  activeTab: string;
  setActiveTab: (value: string) => void;
};

const sections = [
  {
    title: "Account",
    items: [
      {
        id: "overview",
        icon: LayoutDashboard,
        label: "Overview",
      },
      {
        id: "orders",
        icon: Package,
        label: "Order History",
      },
      // {
      //   id: "tracking",
      //   icon: Truck,
      //   label: "Track Shipment",
      // },
      {
        id: "returns",
        icon: RotateCcw,
        label: "Returns & Exchange",
      },
          
      {
        id: "notifications",
        icon: Bell,
        label: "Notifications",
      },
      {
        id: "support",
        icon: BadgeHelp,
        label: "Help & Support",
      }, 
      {
        id: "settings",
        icon: Settings,
        label: "Settings",
      },
    ],
  },
];

export default function AccountSidebar({
  activeTab,
  setActiveTab,
}: Props) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [logoutUser, { isLoading: loggingOut }] = useLogoutUserMutation();

  const handleLogout = async () => {
    try {
      await logoutUser().unwrap();
    } catch {
      // ignore – we still want to clear the local session even if the
      // backend call fails (e.g. token already expired).
    } finally {
      clearClientSession();
            dispatch(logoutAction());
      dispatch(baseApi.util.resetApiState());
      router.push("/");
    }
  };

  return (
    <div className="space-y-6">
      {/* MAIN SIDEBAR */}
      <div className="rounded-[30px] border border-secondary/10 bg-white p-5 md:p-6 shadow-[0_25px_60px_rgba(0,0,0,.05)]">
        {/* TOP CARD — desktop only */}
        {/* <div className="hidden lg:block mb-6 rounded-xl bg-main-background px-4 py-4">
          <p className="text-sm   tracking-[3px] text-text-secondary">
            Client Portal
          </p>

          <h3 className="heading-font mt-2 text-2xl text-secondary">
            Welcome
          </h3>

          <p className="mt-1 text-sm text-text-secondary">
            Manage your luxury experience
          </p>
        </div> */}

        {/* MENU */}
        <div className="space-y-6">
          {sections.map((group) => (
            <div key={group.title}>
              <p className="mb-3 px-2 text-xs font-medium   tracking-[3px] text-text-secondary">
                {group.title}
              </p>

              <nav className="space-y-2">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={`group w-full rounded-xl px-4 py-3 transition-all duration-300 flex items-center gap-3 text-left cursor-pointer ${
                        active
                          ? "bg-secondary text-white shadow-[0_18px_35px_rgba(0,0,0,.08)]"
                          : "text-text-primary hover:bg-main-background"
                      }`}
                    >
                      {/* ICON */}
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full transition-all ${
                          active
                            ? "bg-white/15"
                            : "bg-black/[0.03] group-hover:bg-white"
                        }`}
                      >
                        <Icon size={18} />
                      </div>

                      {/* TEXT */}
                      <span className="flex-1 text-sm font-medium">
                        {item.label}
                      </span>

                      {/* ARROW */}
                      <ChevronRight
                        size={16}
                        className={`transition-all ${
                          active
                            ? "opacity-100 translate-x-0"
                            : "opacity-0 -translate-x-1 group-hover:opacity-60 group-hover:translate-x-0"
                        }`}
                      />
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* LOGOUT */}
        <div className="mt-6 border-t border-secondary/10 pt-5">
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-red-500 transition hover:bg-red-50 disabled:opacity-60"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50">
              <LogOut size={18} />
            </div>

            <span className="text-sm font-medium">{loggingOut ? "Logging out..." : "Logout"}</span>
          </button>
        </div>
      </div>

      {/* SUPPORT CARD */}
      {/* <div className="rounded-[30px] bg-secondary p-6 text-white shadow-[0_20px_45px_rgba(0,0,0,.08)]">
        <p className="text-sm   tracking-[3px] text-white/70">
          Premium Service
        </p>

        <h4 className="heading-font mt-2 text-3xl">
          Concierge Support
        </h4>

        <p className="mt-3 text-sm leading-7 text-white/80">
          Bespoke orders, resizing, gifting, private appointments and luxury assistance.
        </p>

        <button
          onClick={() => setActiveTab("appointments")}
          className="mt-5 h-12 w-full rounded-xl bg-white text-sm   tracking-[3px] text-secondary transition-all duration-300 hover:scale-[1.02]"
        >
          Book Appointment
        </button>
      </div> */}
    </div>
  );
}