"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { auth } from "@eazo/sdk";
import { LogoIcon } from "@/components/Logo";
import { OnboardingScreen } from "@/components/screens/OnboardingScreen";
import { useEazo } from "@eazo/sdk/react";
import { Loader2, Globe } from "lucide-react";
import { useI18n } from "@/lib/i18n/useI18n";

interface Props { onGuestLogin?: () => void; }

export function LoginScreen({ onGuestLogin }: Props) {
  const loading = useEazo((s) => s.auth.loading);
  const { t, lang, setLang } = useI18n();
  const [tab, setTab] = useState<"guest" | "login" | "register">("guest");
  const [guestName, setGuestName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState("");
  const [showOnboarding, setShowOnboarding] = useState(false);

  const handleGuest = useCallback(() => {
    try {
      localStorage.setItem("pv_guest_id", "test-user-seed-001");
      localStorage.setItem("pv_guest_name", guestName.trim() || t("guestUser"));
      // 通知导航栏刷新登录状态
      window.dispatchEvent(new Event("pv_auth_change"));
    } catch { /* ignore */ }
    onGuestLogin?.();
  }, [guestName, onGuestLogin, t]);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) return;
    setAuthLoading(true);
    setError("");
    try {
      await auth.login();
    } catch {
      setError(lang === "zh" ? "登录失败，请检查邮箱和密码" : "Login failed, please check your credentials");
    } finally { setAuthLoading(false); }
  };

  const handleRegister = async () => {
    if (!email.trim() || !password.trim()) return;
    if (password !== confirmPwd) {
      setError(lang === "zh" ? "两次密码不一致" : "Passwords do not match");
      return;
    }
    setAuthLoading(true);
    setError("");
    try {
      await auth.login(); // Eazo 内置 auth — 注册与登录走同一入口
    } catch {
      setError(lang === "zh" ? "注册失败，请稍后重试" : "Registration failed, please try again");
    } finally { setAuthLoading(false); }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      if (tab === "guest") handleGuest();
      else if (tab === "login") handleLogin();
      else handleRegister();
    }
  };

  const TABS = [
    { key: "guest", label: lang === "zh" ? "访客试用" : "Guest" },
    { key: "login", label: lang === "zh" ? "登录" : "Login" },
    { key: "register", label: lang === "zh" ? "注册" : "Register" },
  ] as const;

  return (
    <div className="flex flex-col min-h-svh bg-[#F4F8FC] items-center justify-center px-6">

      {/* Logo */}
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring" as const, stiffness: 300, damping: 30 }}
        className="flex flex-col items-center gap-3 mb-8">
        <LogoIcon size={72} />
        <div className="text-center">
          <h1 className="text-xl font-extrabold text-[#0F172A]">
            {lang === "zh" ? "分身档案" : "Persona Vault"}
          </h1>
          <p className="text-[12px] text-[#94A3B8] mt-0.5">
            {lang === "zh" ? "保护你的每一面" : "Your identities, organized"}
          </p>
        </div>
      </motion.div>

      {/* 卡片 */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring" as const, stiffness: 280, damping: 30, delay: 0.08 }}
        className="w-full max-w-sm bg-white rounded-3xl shadow-sm border border-[#E2E8F0] overflow-hidden">

        {/* Tab 切换 */}
        <div className="flex border-b border-[#F1F5F9]">
          {TABS.map(({ key, label }) => (
            <button key={key} onClick={() => { setTab(key); setError(""); }}
              className={`flex-1 py-3.5 text-[13px] font-semibold transition-colors relative ${tab === key ? "text-[#0066FF]" : "text-[#94A3B8]"}`}>
              {label}
              {tab === key && (
                <motion.div layoutId="login-tab-bar"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0066FF]"
                  transition={{ type: "spring" as const, stiffness: 500, damping: 40 }} />
              )}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-3">
          <AnimatePresence mode="wait">
            {tab === "guest" && (
              <motion.div key="guest"
                initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.18 }} className="space-y-3">
                <input
                  value={guestName}
                  onChange={e => setGuestName(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={lang === "zh" ? "输入昵称（可选）" : "Nickname (optional)"}
                  className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] text-base bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#CBD5E1] focus:outline-none focus:border-[#0066FF] transition-colors"
                />
                <motion.button whileTap={{ scale: 0.97 }} onClick={handleGuest}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#3B82F6] to-[#0066FF] text-white font-bold text-[15px] shadow-md shadow-blue-300/30">
                  {lang === "zh" ? "以访客身份进入" : "Enter as Guest"}
                </motion.button>
                <p className="text-[11px] text-[#94A3B8] text-center">
                  {lang === "zh" ? "访客数据仅保留在本次会话" : "Guest data is session-only"}
                </p>
              </motion.div>
            )}

            {tab === "login" && (
              <motion.div key="login"
                initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.18 }} className="space-y-3">
                <input value={email} onChange={e => setEmail(e.target.value)} onKeyDown={handleKeyDown}
                  type="email" placeholder={lang === "zh" ? "邮箱" : "Email"}
                  className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] text-base bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#CBD5E1] focus:outline-none focus:border-[#0066FF] transition-colors" />
                <input value={password} onChange={e => setPassword(e.target.value)} onKeyDown={handleKeyDown}
                  type="password" placeholder={lang === "zh" ? "密码" : "Password"}
                  className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] text-base bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#CBD5E1] focus:outline-none focus:border-[#0066FF] transition-colors" />
                {error && <p className="text-[12px] text-red-500">{error}</p>}
                <motion.button whileTap={{ scale: 0.97 }} onClick={handleLogin}
                  disabled={authLoading || loading}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#3B82F6] to-[#0066FF] text-white font-bold text-[15px] shadow-md shadow-blue-300/30 flex items-center justify-center gap-2 disabled:opacity-60">
                  {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (lang === "zh" ? "登录" : "Sign In")}
                </motion.button>
                <button onClick={() => setTab("register")}
                  className="w-full text-[12px] text-[#0066FF] py-1">
                  {lang === "zh" ? "没有账号？立即注册 →" : "No account? Register →"}
                </button>
              </motion.div>
            )}

            {tab === "register" && (
              <motion.div key="register"
                initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.18 }} className="space-y-3">
                <input value={email} onChange={e => setEmail(e.target.value)} onKeyDown={handleKeyDown}
                  type="email" placeholder={lang === "zh" ? "邮箱" : "Email"}
                  className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] text-base bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#CBD5E1] focus:outline-none focus:border-[#0066FF] transition-colors" />
                <input value={password} onChange={e => setPassword(e.target.value)} onKeyDown={handleKeyDown}
                  type="password" placeholder={lang === "zh" ? "设置密码" : "Password"}
                  className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] text-base bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#CBD5E1] focus:outline-none focus:border-[#0066FF] transition-colors" />
                <input value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} onKeyDown={handleKeyDown}
                  type="password" placeholder={lang === "zh" ? "确认密码" : "Confirm Password"}
                  className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] text-base bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#CBD5E1] focus:outline-none focus:border-[#0066FF] transition-colors" />
                {error && <p className="text-[12px] text-red-500">{error}</p>}
                <motion.button whileTap={{ scale: 0.97 }} onClick={handleRegister}
                  disabled={authLoading}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#3B82F6] to-[#0066FF] text-white font-bold text-[15px] shadow-md shadow-blue-300/30 flex items-center justify-center gap-2 disabled:opacity-60">
                  {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (lang === "zh" ? "创建账号" : "Create Account")}
                </motion.button>
                <button onClick={() => setTab("login")}
                  className="w-full text-[12px] text-[#94A3B8] py-1">
                  {lang === "zh" ? "已有账号？返回登录" : "Have an account? Sign In"}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* 底部操作区 */}
      <div className="w-full max-w-sm mt-4 flex items-center justify-between px-1">
        {/* 语言切换 */}
        <motion.button whileTap={{ scale: 0.95 }}
          onClick={() => setLang(lang === "zh" ? "en" : "zh")}
          className="flex items-center gap-1.5 text-[12px] text-[#94A3B8] font-medium">
          <Globe className="w-3.5 h-3.5" />
          {lang === "zh" ? "English" : "中文"}
        </motion.button>

        {/* 功能导览 */}
        <motion.button whileTap={{ scale: 0.95 }}
          onClick={() => setShowOnboarding(true)}
          className="text-[12px] text-[#0066FF] font-semibold">
          {lang === "zh" ? "查看功能介绍 →" : "See what's inside →"}
        </motion.button>
      </div>

      {/* 功能导览全屏弹层 */}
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
