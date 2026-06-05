"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useI18n } from "@/lib/i18n/useI18n";
import { Logo } from "@/components/Logo";

function IconPersona({ filled }: { filled: boolean }) {
  return filled ? (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="11" width="18" height="11" rx="2" fill="currentColor"/>
      <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"/>
      <circle cx="12" cy="16" r="1.5" fill="white"/>
    </svg>
  ) : (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2"/>
      <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      <circle cx="12" cy="16" r="1"/>
    </svg>
  );
}

function IconContacts({ filled }: { filled: boolean }) {
  return filled ? (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16 11c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 3-1.34 3-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
    </svg>
  ) : (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="7" r="3"/>
      <path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      <path d="M21 21v-2a4 4 0 0 0-3-3.87"/>
    </svg>
  );
}

function IconProfile({ filled }: { filled: boolean }) {
  return filled ? (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
    </svg>
  ) : (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  );
}

const TAB_KEYS_DAILY = [
  { href: "/",         labelKey: "nav_personas" as const, Icon: IconPersona  },
  { href: "/contacts", labelKey: "nav_contacts" as const, Icon: IconContacts },
  { href: "/profile",  labelKey: "nav_profile"  as const, Icon: IconProfile  },
];

const TAB_KEYS_LARP = TAB_KEYS_DAILY; // Entertainment mode temporarily hidden

function IconCases({ filled }: { filled: boolean }) {
  return filled ? (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20 6h-2.18c.07-.44.18-.88.18-1a3 3 0 0 0-6 0c0 .12.11.56.18 1H10c-.06-.44-.18-.88-.18-1a3 3 0 0 0-6 0c0 .12.11.56.18 1H2a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2z" opacity=".3"/>
      <path d="M12 2a1 1 0 0 1 1 1c0 .55-.45 1-1 1s-1-.45-1-1a1 1 0 0 1 1-1zM7 2a1 1 0 0 1 1 1c0 .55-.45 1-1 1s-1-.45-1-1a1 1 0 0 1 1-1zM2 6h20v2H2V6zm2 4h14v2H4v-2zm0 4h10v2H4v-2z"/>
    </svg>
  ) : (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 6h20v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6z"/>
      <path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>
      <line x1="8" y1="12" x2="16" y2="12"/>
      <line x1="8" y1="16" x2="12" y2="16"/>
    </svg>
  );
}

export function BottomTabBar() {
  const pathname = usePathname();
  const { t } = useI18n();
  const [appMode, setAppMode] = useState("daily");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const check = () => {
      const guestId = localStorage.getItem("pv_guest_id");
      const session = document.cookie.includes("eazo_session");
      setVisible(!!(guestId || session));
      setAppMode(localStorage.getItem("pv_app_mode") ?? "daily");
    };
    check();
    window.addEventListener("pv_auth_change", check);
    window.addEventListener("storage", check);
    return () => {
      window.removeEventListener("pv_auth_change", check);
      window.removeEventListener("storage", check);
    };
  }, [pathname]);

  const TAB_KEYS = appMode === "larp" ? TAB_KEYS_LARP : TAB_KEYS_DAILY;
  if (!visible) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 md:hidden bg-white/95 dark:bg-[#1E293B]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] z-20">
      <div className="flex justify-around items-center h-14">
        {TAB_KEYS.map((tab) => {
          const isActive = tab.href === "/"
            ? pathname === "/" || pathname.startsWith("/personas") || pathname.startsWith("/ai-generator")
            : pathname.startsWith(tab.href);
          return (
            <Link key={tab.href} href={tab.href}
              className="flex flex-col items-center gap-0.5 min-h-[44px] min-w-[56px] justify-center">
              <motion.div whileTap={{ scale: 0.88 }} className="flex flex-col items-center gap-0.5">
                <span style={{ color: isActive ? "#0066FF" : "#94A3B8" }}>
                  <tab.Icon filled={isActive} />
                </span>
                <span className="text-[10px] font-medium" style={{ color: isActive ? "#0066FF" : "#94A3B8" }}>
                  {t(tab.labelKey)}
                </span>
              </motion.div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function SidebarNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const check = () => {
      const guestId = localStorage.getItem("pv_guest_id");
      const session = document.cookie.includes("eazo_session");
      setVisible(!!(guestId || session));
    };
    check();
    window.addEventListener("pv_auth_change", check);
    window.addEventListener("storage", check);
    return () => {
      window.removeEventListener("pv_auth_change", check);
      window.removeEventListener("storage", check);
    };
  }, [pathname]);
  if (!visible) return null;

  return (
    <aside className="hidden md:flex flex-col w-52 border-r border-[#E2E8F0] dark:border-[#334155] px-3 py-6 gap-1 bg-white dark:bg-[#0F172A] fixed top-0 left-0 h-full z-30">
      <div className="px-3 mb-5 flex items-center gap-2">
        <Logo size={28} />
        <span className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">Persona Vault</span>
      </div>
      {TAB_KEYS_DAILY.map((tab) => {
        const isActive = tab.href === "/"
          ? pathname === "/" || pathname.startsWith("/personas") || pathname.startsWith("/ai-generator")
          : pathname.startsWith(tab.href);
        return (
          <Link key={tab.href} href={tab.href}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${isActive ? "bg-[#EFF6FF] text-[#0066FF] dark:bg-[#1E3A5F]" : "text-[#475569] dark:text-[#94A3B8] hover:bg-[#F4F8FC] dark:hover:bg-[#1E293B]"}`}>
            <span style={{ color: isActive ? "#0066FF" : "#94A3B8" }}><tab.Icon filled={isActive} /></span>
            <span>{t(tab.labelKey)}</span>
          </Link>
        );
      })}
    </aside>
  );
}
