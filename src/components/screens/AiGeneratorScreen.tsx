"use client";
import { useI18n } from "@/lib/i18n/useI18n";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Loader2, Check, Pencil } from "lucide-react";
import { request } from "@/lib/api/request";
import { memory } from "@eazo/sdk";

// 可编辑的字段配置 — 在组件内动态生成以支持 i18n
function useFields(t: (k: string) => string): { key: string; label: string; placeholder: string; multiline?: boolean }[] {
  return [
    { key: "alias",      label: t("ai_field_alias"),     placeholder: t("ai_field_alias_ph") },
    { key: "occupation", label: t("ai_field_occ"),        placeholder: t("ai_field_occ_ph") },
    { key: "city",       label: t("ai_field_city"),       placeholder: t("ai_field_city_ph") },
    { key: "age",        label: t("ai_field_age"),        placeholder: t("ai_field_age_ph") },
    { key: "backstory",  label: t("ai_field_backstory"),  placeholder: t("ai_field_backstory_ph"), multiline: true },
  ];
}

const inputCls = "w-full px-0 py-0.5 text-[13px] bg-transparent text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#C8D4E0] focus:outline-none resize-none border-none";

export function AiGeneratorScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const FIELDS = useFields(t as (k: string) => string);
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const [saved, setSaved] = useState(false);

  const runGeneration = async () => {
    if (!prompt.trim()) return;
    setGenerating(true);
    setDraft(null);
    setSaved(false);
    try {
      const res = await request("/api/ai/generate-persona", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "daily", prompt: prompt.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setDraft(data.persona || {});
      }
    } finally { setGenerating(false); }
  };

  const updateField = (key: string, val: string) => {
    setDraft((prev) => prev ? { ...prev, [key]: val } : prev);
  };

  const savePersona = async () => {
    if (!draft) return;
    try {
      const res = await request("/api/personas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.alias || t("ai_gen_name_fallback"),
          type: "daily",
          alias: draft.alias || null,
          occupation: draft.occupation || null,
          city: draft.city || null,
          age: draft.age || null,
          backstory: draft.backstory || null,
          badge: draft.badge || null,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        memory.reportAction({
          content: `User AI-generated persona: "${created.name}"`,
          event_type: "create",
          page: "ai-generator",
          metadata: { type: "generate_persona", persona_id: created.id },
        }).catch(() => {});
        setSaved(true);
        setTimeout(() => router.push(`/personas/${created.id}`), 600);
      }
    } catch { /* ignore */ }
  };

  // 回车触发生成（textarea 内不触发）
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        const tag = (e.target as HTMLElement).tagName;
        if (tag !== "TEXTAREA" && !generating && !draft) runGeneration();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-white/10 dark:bg-black/20 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
      <motion.div
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring" as const, stiffness: 380, damping: 38 }}
        drag="y" dragConstraints={{ top: 0 }} dragElastic={0.15}
        onDragEnd={(_, info) => { if (info.offset.y > 120 || info.velocity.y > 500) router.push("/"); }}
        className="w-full max-w-lg bg-white dark:bg-[#1E293B] rounded-t-3xl md:rounded-3xl flex flex-col max-h-[92svh]"
      >
        {/* 顶部 */}
        <div className="flex-shrink-0 pt-3 px-5 pb-3 flex items-center justify-between relative border-b border-[#F1F5F9] dark:border-[#334155]">
          <div className="w-10 h-1 bg-[#E2E8F0] rounded-full absolute left-1/2 -translate-x-1/2 top-3" />
          <div className="flex items-center gap-1.5 mt-2">
            <Sparkles className="w-4 h-4 text-[#0066FF]" />
            <span className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{t("ai_modal_title")}</span>
          </div>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => router.push("/")}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-[#334155] text-[#94A3B8] mt-2">
            <X className="w-4 h-4" />
          </motion.button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-4 pt-4">
          {/* 输入框 */}
          <div className="space-y-2.5">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t("ai_modal_ph")}
              rows={3}
              className="w-full p-3.5 rounded-2xl border border-[#E2E8F0] dark:border-[#334155] focus:outline-none focus:border-[#0066FF] text-base bg-slate-50 dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] resize-none transition-colors"
              autoFocus
            />
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={runGeneration}
              disabled={!prompt.trim() || generating}
              className="w-full h-11 bg-gradient-to-r from-[#0066FF] to-[#06B6D4] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-40 shadow-md shadow-blue-500/20"
            >
              {generating
                ? <><Loader2 className="w-4 h-4 animate-spin" />{t("generating")}</>
                : <><Sparkles className="w-4 h-4" />{draft ? t("generateBtn") : t("ai_modal_start")}</>
              }
            </motion.button>
          </div>

          {/* 可编辑预览卡片 */}
          <AnimatePresence>
            {draft && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
                className="rounded-2xl border border-[#E2E8F0] dark:border-[#334155] overflow-hidden"
              >
                {/* 卡头 */}
                <div className="px-4 py-2.5 bg-[#F8FAFF] dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#334155] flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#0066FF] uppercase tracking-wider">{t("generatedResult")}</span>
                  <span className="flex items-center gap-1 text-[11px] text-[#94A3B8]">
                    <Pencil className="w-3 h-3" />{t("ai_click_edit")}
                  </span>
                </div>

                {/* 字段列表 */}
                <div className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                  {FIELDS.filter(f => draft[f.key] !== undefined && draft[f.key] !== "").map((f) => (
                    <div key={f.key} className="flex items-start gap-3 px-4 py-3 group">
                      <span className="text-[11px] text-[#94A3B8] w-14 flex-shrink-0 pt-1 font-medium">{f.label}</span>
                      <div className="flex-1 min-w-0">
                        {f.multiline ? (
                          <textarea
                            value={draft[f.key] || ""}
                            onChange={(e) => updateField(f.key, e.target.value)}
                            placeholder={f.placeholder}
                            rows={2}
                            className={inputCls + " leading-relaxed"}
                          />
                        ) : (
                          <input
                            value={draft[f.key] || ""}
                            onChange={(e) => updateField(f.key, e.target.value)}
                            placeholder={f.placeholder}
                            className={inputCls}
                          />
                        )}
                      </div>
                      {/* 编辑指示器 */}
                      <Pencil className="w-3 h-3 text-[#C8D4E0] group-focus-within:text-[#0066FF] flex-shrink-0 mt-1 transition-colors" />
                    </div>
                  ))}
                </div>

                {/* 保存按钮 */}
                <div className="p-3 bg-[#F8FAFF] dark:bg-[#0F172A] border-t border-[#E2E8F0] dark:border-[#334155]">
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={savePersona}
                    disabled={saved || !draft.alias}
                    className={`w-full h-11 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors ${
                      saved
                        ? "bg-emerald-500 text-white"
                        : "bg-[#0066FF] text-white shadow-md shadow-blue-500/20 disabled:opacity-40"
                    }`}
                  >
                    {saved ? <><Check className="w-4 h-4" />{t("ai_saved")}</> : t("ai_save_vault")}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
