"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { LogoIcon } from "@/components/Logo";
import { Shield, Users, GitBranch, Sparkles, Clock, Search } from "lucide-react";

const FEATURES = [
  {
    icon: Shield,
    color: "#0066FF",
    bg: "#EFF6FF",
    title: "Privacy-First Personas",
    desc: "Create multiple identities for different social contexts — dating, work, online communities. Keep your real info private without getting tangled up.",
  },
  {
    icon: Users,
    color: "#7C3AED",
    bg: "#F5F3FF",
    title: "Contact × Persona Binding",
    desc: "Bind each contact to the persona you used with them. Never mix up what you told to whom, even when the same person appears across different contexts.",
  },
  {
    icon: Clock,
    color: "#059669",
    bg: "#ECFDF5",
    title: "Interaction Timeline",
    desc: "Log every interaction — memos, anniversaries, gift exchanges, events. Your history is searchable and always consistent.",
  },
  {
    icon: Sparkles,
    color: "#D97706",
    bg: "#FFFBEB",
    title: "AI Conflict Prediction",
    desc: "Before you speak, AI checks for contradictions across your personas and warns you when stories might clash.",
  },
  {
    icon: GitBranch,
    color: "#0066FF",
    bg: "#EFF6FF",
    title: "Relationship Graph",
    desc: "Visualize how contacts connect across different personas. Spot shared relationships and information leak risks at a glance.",
  },
  {
    icon: Search,
    color: "#475569",
    bg: "#F8FAFC",
    title: "Smart Search",
    desc: "Find any interaction, contact, or persona in seconds. Search forward by name or backward from a keyword — however your memory works.",
  },
];

const SCENARIOS = [
  { emoji: "🕵️", title: "Privacy Protection", desc: "Use a pseudonym and alternate details without losing track of what you've said." },
  { emoji: "💼", title: "Workplace Boundaries", desc: "Keep your professional and personal identities cleanly separated." },
  { emoji: "🎭", title: "LARP & Murder Mystery", desc: "Manage character sheets, secrets, and NPC relationships for any game session." },
  { emoji: "🔍", title: "Case & Investigation", desc: "Map relationship networks, track clues, and let AI reason through the logic." },
];

const fade = { hidden: { opacity: 0, y: 24 }, show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.07, type: "spring" as const, stiffness: 280, damping: 32 } }) };

export function LandingScreen() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-white font-sans">
      {/* Nav */}
      <nav className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-[#F1F5F9]">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LogoIcon size={32} />
            <span className="text-[15px] font-extrabold text-[#0F172A]">Persona Vault</span>
          </div>
          <motion.button whileTap={{ scale: 0.96 }}
            onClick={() => router.push("/")}
            className="px-4 py-1.5 rounded-full bg-[#0066FF] text-white text-[13px] font-semibold shadow-sm shadow-blue-300/40">
            Get Started
          </motion.button>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-5 pt-16 pb-12 text-center">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 28 }}
          className="inline-flex mb-5">
          <LogoIcon size={80} />
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="text-4xl md:text-5xl font-extrabold text-[#0F172A] leading-tight mb-4">
          One person,<br className="md:hidden" /> many <span className="text-[#0066FF]">personas</span>.
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
          className="text-[#64748B] text-[16px] md:text-lg max-w-xl mx-auto mb-8 leading-relaxed">
          Persona Vault helps you manage multiple social identities, track exactly what you've told each person, and let AI warn you before stories collide.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}
          className="flex flex-col sm:flex-row gap-3 justify-center">
          <motion.button whileTap={{ scale: 0.96 }}
            onClick={() => router.push("/")}
            className="px-7 py-3 rounded-full bg-[#0066FF] text-white font-bold text-[15px] shadow-lg shadow-blue-300/40">
            Try it Free
          </motion.button>
          <motion.button whileTap={{ scale: 0.96 }}
            onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
            className="px-7 py-3 rounded-full border border-[#E2E8F0] text-[#475569] font-semibold text-[15px]">
            See Features
          </motion.button>
        </motion.div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-5xl mx-auto px-5 py-14">
        <h2 className="text-2xl md:text-3xl font-extrabold text-[#0F172A] text-center mb-2">Everything you need to stay consistent</h2>
        <p className="text-[#94A3B8] text-center mb-10 text-[14px]">Built for people who take their privacy seriously — without the spreadsheet overhead.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} custom={i} variants={fade} initial="hidden" whileInView="show" viewport={{ once: true }}
              className="p-5 rounded-2xl border border-[#F1F5F9] bg-white shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: f.bg }}>
                <f.icon className="w-5 h-5" style={{ color: f.color }} strokeWidth={1.8} />
              </div>
              <h3 className="text-[14px] font-bold text-[#0F172A] mb-1.5">{f.title}</h3>
              <p className="text-[13px] text-[#64748B] leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Scenarios */}
      <section className="bg-[#F8FAFC] py-14">
        <div className="max-w-5xl mx-auto px-5">
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#0F172A] text-center mb-2">Built for real-world scenarios</h2>
          <p className="text-[#94A3B8] text-center mb-10 text-[14px]">Whether you're protecting your privacy or playing a character, Persona Vault adapts.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SCENARIOS.map((s, i) => (
              <motion.div key={s.title} custom={i} variants={fade} initial="hidden" whileInView="show" viewport={{ once: true }}
                className="p-5 rounded-2xl bg-white border border-[#F1F5F9] shadow-sm flex gap-4 items-start">
                <span className="text-3xl leading-none">{s.emoji}</span>
                <div>
                  <h3 className="text-[14px] font-bold text-[#0F172A] mb-1">{s.title}</h3>
                  <p className="text-[13px] text-[#64748B] leading-relaxed">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy Promise */}
      <section className="max-w-5xl mx-auto px-5 py-14 text-center">
        <div className="inline-flex items-center gap-2 bg-[#EFF6FF] text-[#0066FF] px-4 py-2 rounded-full text-[13px] font-semibold mb-4">
          <Shield className="w-4 h-4" /> Privacy Guarantee
        </div>
        <h2 className="text-2xl font-extrabold text-[#0F172A] mb-3">Your secrets stay yours.</h2>
        <p className="text-[#64748B] max-w-md mx-auto text-[14px] leading-relaxed mb-8">
          All data is encrypted and stored locally on your device. Nothing is sent to third-party servers. No ads. No data mining. Ever.
        </p>
        <motion.button whileTap={{ scale: 0.96 }}
          onClick={() => router.push("/")}
          className="px-8 py-3 rounded-full bg-[#0F172A] text-white font-bold text-[15px] shadow-lg">
          Start Building Your Vault
        </motion.button>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#F1F5F9] py-6">
        <div className="max-w-5xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <LogoIcon size={24} />
            <span className="text-[13px] font-bold text-[#0F172A]">Persona Vault</span>
          </div>
          <p className="text-[12px] text-[#94A3B8]">© 2025 Persona Vault. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
