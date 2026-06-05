"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEazo } from "@eazo/sdk/react";
import { auth } from "@eazo/sdk";
import { ChevronRight, Shield, Lock, Globe, LogOut, User, Database, Trash2, Bell, BookOpen } from "lucide-react";
import { OnboardingScreen } from "@/components/screens/OnboardingScreen";
import { useI18n } from "@/lib/i18n/useI18n";
import type { Lang } from "@/lib/i18n/translations";

function Row({ icon: Icon, label, value, onClick, danger, rightEl }: {
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
  label: string; value?: string; onClick?: () => void; danger?: boolean;
  rightEl?: React.ReactNode;
}) {
  return (
    <motion.button whileTap={{ scale: 0.98 }} onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3.5 bg-white border-b border-[#F1F5F9] text-left">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${danger ? "bg-red-50" : "bg-[#F4F8FC]"}`}>
        <Icon className={`w-4 h-4 ${danger ? "text-[#EF4444]" : "text-[#475569]"}`} strokeWidth={1.8} />
      </div>
      <span className={`flex-1 text-[14px] font-medium ${danger ? "text-[#EF4444]" : "text-[#0F172A]"}`}>{label}</span>
      {rightEl ?? (<>
        {value && <span className="text-[12px] text-[#94A3B8] mr-1">{value}</span>}
        <ChevronRight className="w-4 h-4 text-[#CBD5E1] flex-shrink-0" />
      </>)}
    </motion.button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      {title && <div className="px-4 py-2 bg-[#F8FAFC]"><span className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">{title}</span></div>}
      {children}
    </div>
  );
}

export function ProfileScreen() {
  const router = useRouter();
  const { t, lang, setLang } = useI18n();
  const user = useEazo((s) => s.auth.user);
  const [notifications, setNotifications] = useState(true);
  const [appMode, setAppMode] = useState(() => {
    try { return localStorage.getItem("pv_app_mode") ?? "daily"; } catch { return "daily"; }
  });
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showLangPicker, setShowLangPicker] = useState(false);

  const isGuest = !user && typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
  const guestName = typeof window !== "undefined" ? (localStorage.getItem("pv_guest_name") ?? t("guestUser")) : t("guestUser");

  const handleLogout = () => {
    if (isGuest) {
      try { localStorage.removeItem("pv_guest_id"); localStorage.removeItem("pv_guest_name"); } catch {/**/ }
      router.push("/");
    } else {
      auth.logout?.().catch(() => {}).finally(() => router.push("/"));
    }
  };

  const toggleMode = () => {
    const next = appMode === "daily" ? "larp" : "daily";
    setAppMode(next);
    try { localStorage.setItem("pv_app_mode", next); } catch {/**/ }
  };

  return (
    <div className="flex flex-col min-h-svh bg-[#F8FAFC]">
      <div className="px-4 pt-5 pb-3 flex items-center gap-3 bg-white sticky top-0 z-20 border-b border-[#F1F5F9]">
        <Shield className="w-5 h-5 text-[#0066FF]" strokeWidth={1.8} />
        <span className="text-[15px] font-bold text-[#0F172A]">{t("profileTitle")}</span>
      </div>

      <div className="flex-1 overflow-y-auto pb-24">
        {/* 用户卡 */}
        <div className="mx-4 mt-4 mb-5 p-4 rounded-2xl bg-white border border-[#F1F5F9] flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-cyan-500 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
            {((user?.name || guestName || "?")[0]?.toUpperCase() ?? "?")}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-bold text-[#0F172A] truncate">{user?.name || guestName}</p>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">{isGuest ? t("guestUserMode") : (user?.email || "")}</p>
          </div>
          {isGuest && (
            <motion.button whileTap={{ scale: 0.96 }} onClick={() => auth.login?.().catch(() => {})}
              className="px-3 py-1.5 rounded-full bg-[#0066FF] text-white text-[11px] font-semibold flex-shrink-0">
              {t("upgradeToAccount")}
            </motion.button>
          )}
        </div>

        <Section title={t("appSettings")}>
          <Row icon={Bell} label={t("notifications")} rightEl={
            <div className={`w-11 h-6 rounded-full flex items-center px-0.5 transition-colors cursor-pointer ${notifications ? "bg-[#0066FF]" : "bg-[#E2E8F0]"}`}
              onClick={(e) => { e.stopPropagation(); setNotifications(v => !v); }}>
              <motion.div animate={{ x: notifications ? 20 : 0 }} transition={{ type: "spring" as const, stiffness: 500, damping: 40 }}
                className="w-5 h-5 rounded-full bg-white shadow-sm" />
            </div>
          } />
          {/* App mode toggle hidden — entertainment mode temporarily disabled */}
          <Row icon={Globe} label={t("languageLabel")} value={lang === "en" ? "English" : "中文"} onClick={() => setShowLangPicker(true)} />
        </Section>

        <Section title={t("account")}>
          <Row icon={Shield} label={t("privacyPolicy")} onClick={() => setShowPrivacy(true)} />
          <Row icon={Database} label={t("localDataMgmt")}
            onClick={() => { import("sonner").then(({ toast }) => toast(t("developingTip"))); }} />
          <Row icon={BookOpen} label={t("featureTour")} onClick={() => setShowOnboarding(true)} />
        </Section>

        <Section title="">
          <Row icon={LogOut} label={t("logoutBtn")} onClick={() => setConfirmLogout(true)} />
          <Row icon={Trash2} label={t("deleteAccount")} danger onClick={() => setConfirmDelete(true)} />
        </Section>

        <p className="px-4 py-3 text-[11px] text-[#94A3B8] text-center">{t("conflictReminderOn")}</p>
      </div>

      {/* 语言选择 */}
      <AnimatePresence>
        {showLangPicker && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/20 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
            onClick={() => setShowLangPicker(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-t-3xl p-6 space-y-3">
              <div className="w-10 h-1 bg-[#E2E8F0] rounded-full mx-auto mb-2" />
              <h3 className="text-[15px] font-bold text-[#0F172A] mb-3">{t("languageLabel")}</h3>
              {([["en", "English"], ["zh", "中文"]] as [Lang, string][]).map(([code, label]) => (
                <motion.button key={code} whileTap={{ scale: 0.97 }}
                  onClick={() => { setLang(code); setShowLangPicker(false); }}
                  className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl border transition-colors ${lang === code ? "bg-[#EFF6FF] border-[#0066FF]/30 text-[#0066FF]" : "bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]"}`}>
                  <span className="text-[14px] font-semibold">{label}</span>
                  {lang === code && <div className="w-2 h-2 rounded-full bg-[#0066FF]" />}
                </motion.button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 隐私政策 */}
      <AnimatePresence>
        {showPrivacy && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/20 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
            onClick={() => setShowPrivacy(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-t-3xl p-6 space-y-3">
              <h3 className="text-[15px] font-bold text-[#0F172A]">{t("privacyPolicy")}</h3>
              <p className="text-[13px] text-[#475569] leading-relaxed">{t("privacyPolicyContent")}</p>
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setShowPrivacy(false)}
                className="w-full py-3 rounded-xl bg-[#F4F8FC] text-[13px] font-semibold text-[#475569]">{t("close2")}</motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 退出确认 */}
      <AnimatePresence>
        {confirmLogout && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/20 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
            onClick={() => setConfirmLogout(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-t-3xl p-6 space-y-3">
              <h3 className="text-[15px] font-bold text-[#0F172A]">{t("logoutConfirm")}</h3>
              <div className="flex gap-3 pt-1">
                <motion.button whileTap={{ scale: 0.97 }} onClick={() => setConfirmLogout(false)}
                  className="flex-1 py-3 rounded-xl bg-[#F4F8FC] text-[13px] font-semibold text-[#475569]">{t("logoutNo")}</motion.button>
                <motion.button whileTap={{ scale: 0.97 }} onClick={handleLogout}
                  className="flex-1 py-3 rounded-xl bg-[#EF4444] text-white text-[13px] font-semibold">{t("logoutYes")}</motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 注销确认 */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/20 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
            onClick={() => setConfirmDelete(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-t-3xl p-6 space-y-3">
              <h3 className="text-[15px] font-bold text-[#EF4444]">{t("deleteAccount")}</h3>
              <p className="text-[13px] text-[#475569] leading-relaxed">{t("deleteAccountConfirm")}</p>
              <div className="flex gap-3 pt-1">
                <motion.button whileTap={{ scale: 0.97 }} onClick={() => setConfirmDelete(false)}
                  className="flex-1 py-3 rounded-xl bg-[#F4F8FC] text-[13px] font-semibold text-[#475569]">{t("deleteAccountNo")}</motion.button>
                <motion.button whileTap={{ scale: 0.97 }} onClick={() => auth.logout?.().catch(() => {}).finally(() => router.push("/"))}
                  className="flex-1 py-3 rounded-xl bg-[#EF4444] text-white text-[13px] font-semibold">{t("deleteAccountYes")}</motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feature Onboarding */}
      <AnimatePresence>
        {showOnboarding && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-white">
            <OnboardingScreen onDone={() => setShowOnboarding(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
