"use client";
import { useI18n } from "@/lib/i18n/useI18n";
import { useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Sparkles, Save, AlertTriangle, CheckCircle, XCircle, Target } from "lucide-react";
import { request } from "@/lib/api/request";

export function ReasoningNotes({ caseId }: { caseId: string }) {
  const { t } = useI18n();
  const [content, setContent] = useState("");
  const [saved, setSaved] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    const res = await request(`/api/cases/${caseId}/reasoning`);
    if (res.ok) {
      const data = await res.json();
      if (data?.content) setContent(data.content);
      if (data?.aiAnalysis) setAnalysis(data.aiAnalysis);
    }
  }, [caseId]);

  useState(() => { load(); });

  const save = async () => {
    setSaving(true);
    await request(`/api/cases/${caseId}/reasoning`, { method: "PUT", body: JSON.stringify({ content }) });
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const analyze = async () => {
    setAnalyzing(true);
    const res = await request(`/api/cases/${caseId}/reasoning/analyze`, { method: "POST", body: JSON.stringify({ reasoning: content }) });
    if (res.ok) {
      const data = await res.json();
      setAnalysis(data.analysis ?? "");
      await request(`/api/cases/${caseId}/reasoning`, { method: "PUT", body: JSON.stringify({ content, aiAnalysis: data.analysis }) });
    }
    setAnalyzing(false);
  };

  const parseSection = (text: string, emoji: string) => {
    const idx = text.indexOf(emoji);
    if (idx === -1) return null;
    const end = ["\n⚠️", "\n📎", "\n✅", "\n🎯", "\n\n\n"].reduce((min, m) => {
      const i = text.indexOf(m, idx + emoji.length);
      return i !== -1 && i < min ? i : min;
    }, text.length);
    return text.slice(idx, end).replace(emoji, "").trim();
  };

  const sections = analysis ? [
    { emoji: "⚠️", label: t("reasoning_flaws"), icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />, bg: "bg-amber-50 border-amber-100" },
    { emoji: "📎", label: t("reasoning_missing"), icon: <XCircle className="w-3.5 h-3.5 text-red-400" />, bg: "bg-red-50 border-red-100" },
    { emoji: "✅", label: t("reasoning_strong"), icon: <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />, bg: "bg-emerald-50 border-emerald-100" },
    { emoji: "🎯", label: t("reasoning_next"), icon: <Target className="w-3.5 h-3.5 text-blue-500" />, bg: "bg-blue-50 border-blue-100" },
  ].map(s => ({ ...s, content: parseSection(analysis, s.emoji) })).filter(s => s.content) : [];

  return (
    <div className="flex flex-col gap-3 px-4 py-3">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold text-[#0F172A]">推理笔记</span>
        <span className="text-[11px] text-[#94A3B8]">{content.length} 字</span>
      </div>

      <textarea value={content} onChange={e => setContent(e.target.value)}
        placeholder={t("reasoning_placeholder")}
        className="w-full min-h-[200px] px-4 py-3 rounded-xl border border-[#E2E8F0] text-[14px] leading-relaxed focus:outline-none focus:border-[#0066FF] resize-none bg-white"
      />

      <div className="flex gap-2">
        <motion.button whileTap={{ scale: 0.95 }} onClick={save} disabled={saving || !content}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#F4F8FC] text-[#0066FF] text-[13px] font-semibold disabled:opacity-40">
          <Save className="w-4 h-4" />
          {saving ? t("reasoning_saving") : saved ? t("reasoning_saved") : t("reasoning_save")}
        </motion.button>
        <motion.button whileTap={{ scale: 0.95 }} onClick={analyze} disabled={analyzing || content.length < 20}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0066FF] text-white text-[13px] font-semibold disabled:opacity-40">
          <Sparkles className="w-4 h-4" />
          {analyzing ? t("reasoning_analyzing") : t("reasoning_analyze")}
        </motion.button>
      </div>

      {sections.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wide">AI 分析结果</span>
          {sections.map(s => (
            <div key={s.emoji} className={`p-3 rounded-xl border ${s.bg}`}>
              <div className="flex items-center gap-1.5 mb-1">
                {s.icon}
                <span className="text-[11px] font-bold text-[#475569]">{s.label}</span>
              </div>
              <p className="text-[12px] text-[#475569] leading-relaxed whitespace-pre-wrap">{s.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
