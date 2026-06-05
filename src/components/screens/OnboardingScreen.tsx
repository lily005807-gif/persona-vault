"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Users, Clock, Sparkles, GitBranch, ChevronRight, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/useI18n";

export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const [idx, setIdx] = useState(0);

  const SLIDES = [
    {
      icon: Shield,
      color: "#0066FF",
      bg: "from-blue-50 to-blue-100",
      title: t("ob_title_1"),
      subtitle: t("ob_sub_1"),
      desc: t("ob_desc_1"),
    },
    {
      icon: Users,
      color: "#7C3AED",
      bg: "from-purple-50 to-purple-100",
      title: t("ob_title_2"),
      subtitle: t("ob_sub_2"),
      desc: t("ob_desc_2"),
    },
    {
      icon: Clock,
      color: "#059669",
      bg: "from-emerald-50 to-emerald-100",
      title: t("ob_title_3"),
      subtitle: t("ob_sub_3"),
      desc: t("ob_desc_3"),
    },
    {
      icon: Sparkles,
      color: "#D97706",
      bg: "from-amber-50 to-amber-100",
      title: t("ob_title_4"),
      subtitle: t("ob_sub_4"),
      desc: t("ob_desc_4"),
    },
    {
      icon: GitBranch,
      color: "#0066FF",
      bg: "from-sky-50 to-sky-100",
      title: t("ob_title_5"),
      subtitle: t("ob_sub_5"),
      desc: t("ob_desc_5"),
    },
  ];

  const slide = SLIDES[idx];
  const isLast = idx === SLIDES.length - 1;

  return (
    <div className="flex flex-col min-h-svh bg-white">
      <div className="flex justify-end px-5 pt-5">
        <button onClick={onDone} className="text-[#94A3B8] p-1">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center pb-8">
        <AnimatePresence mode="wait">
          <motion.div key={idx}
            initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}
            transition={{ type: "spring" as const, stiffness: 320, damping: 36 }}
            className="flex flex-col items-center gap-5 w-full max-w-sm">
            <div className={`w-24 h-24 rounded-3xl bg-gradient-to-br ${slide.bg} flex items-center justify-center shadow-sm`}>
              <slide.icon className="w-10 h-10" style={{ color: slide.color }} strokeWidth={1.6} />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest mb-1" style={{ color: slide.color }}>
                {slide.subtitle}
              </p>
              <h2 className="text-2xl font-extrabold text-[#0F172A] mb-3">{slide.title}</h2>
              <p className="text-[14px] text-[#64748B] leading-relaxed">{slide.desc}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex justify-center gap-1.5 pb-6">
        {SLIDES.map((_, i) => (
          <motion.div key={i}
            animate={{ width: i === idx ? 20 : 6, backgroundColor: i === idx ? "#0066FF" : "#E2E8F0" }}
            transition={{ type: "spring" as const, stiffness: 400, damping: 36 }}
            className="h-1.5 rounded-full cursor-pointer"
            onClick={() => setIdx(i)} />
        ))}
      </div>

      <div className="px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <motion.button whileTap={{ scale: 0.97 }}
          onClick={() => isLast ? onDone() : setIdx(i => i + 1)}
          className="w-full h-12 rounded-2xl bg-[#0066FF] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-md shadow-blue-300/30">
          {isLast ? t("ob_getstarted") : t("ob_next")}
          {!isLast && <ChevronRight className="w-4 h-4" />}
        </motion.button>
        {!isLast && (
          <button onClick={onDone} className="w-full mt-2 h-9 text-[13px] text-[#94A3B8]">
            {t("ob_skip")}
          </button>
        )}
      </div>
    </div>
  );
}
