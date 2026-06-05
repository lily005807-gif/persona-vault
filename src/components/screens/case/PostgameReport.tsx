"use client";
import { useI18n } from "@/lib/i18n/useI18n";
import { useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Trophy, Sparkles, Star, BarChart2, Lightbulb, Users } from "lucide-react";
import { request } from "@/lib/api/request";

interface Character { id: number; name: string; faction: string; }

export function PostgameReport({ caseId, caseName, characters }: {
  caseId: string; caseName: string; characters: Character[];
}) {
  const { t } = useI18n();
  const [report, setReport] = useState<{ aiSummary: string; score: number; clueCount: number; dialogueCount: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [mySuspect, setMySuspect] = useState("");
  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    const res = await request(`/api/cases/${caseId}/report`);
    if (res.ok) { const d = await res.json(); if (d?.aiSummary) setReport(d); }
    setLoading(false);
  }, [caseId]);

  useState(() => { load(); });

  const generate = async () => {
    setGenerating(true);
    const res = await request(`/api/cases/${caseId}/report/generate`, {
      method: "POST",
      body: JSON.stringify({ caseName, mySuspect }),
    });
    if (res.ok) {
      const data = await res.json();
      setReport(data);
      await request(`/api/cases/${caseId}/report`, {
        method: "POST",
        body: JSON.stringify({ aiSummary: data.aiSummary, score: data.score }),
      });
    }
    setGenerating(false);
  };

  const scoreColor = (s: number) => s >= 80 ? "#059669" : s >= 60 ? "#F59E0B" : "#EF4444";
  const scoreLabel = (s: number) => s >= 80 ? "出色" : s >= 60 ? "良好" : "需改进";

  return (
    <div className="flex flex-col gap-4 px-4 py-3">
      {loading ? (
        <div className="flex justify-center py-10"><div className="w-5 h-5 border-2 border-[#0066FF] border-t-transparent rounded-full animate-spin" /></div>
      ) : report ? (
        <>
          {/* Score card */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: scoreColor(report.score) + "20", border: `2px solid ${scoreColor(report.score)}` }}>
              <span className="text-2xl font-black" style={{ color: scoreColor(report.score) }}>{report.score}</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#F59E0B]" />
                <span className="text-[14px] font-bold text-[#0F172A]">表现评分</span>
              </div>
              <p className="text-[12px] text-[#475569] mt-0.5">{scoreLabel(report.score)} · {report.clueCount} 条线索 · {report.dialogueCount} 次对话</p>
            </div>
          </div>

          {/* AI Summary */}
          <div className="p-4 rounded-2xl bg-white border border-[#F1F5F9]">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-[#0066FF]" />
              <span className="text-[13px] font-bold text-[#0F172A]">{t("report_ai_label")}</span>
            </div>
            <p className="text-[13px] text-[#475569] leading-relaxed whitespace-pre-wrap">{report.aiSummary}</p>
          </div>

          <motion.button whileTap={{ scale: 0.95 }} onClick={() => { setReport(null); loadedRef.current = false; }}
            className="py-2.5 rounded-xl bg-[#F4F8FC] text-[#475569] text-[13px] font-semibold">
            {t("report_regenerate")}
          </motion.button>
        </>
      ) : (
        <>
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center">
              <BarChart2 className="w-7 h-7 text-[#0066FF]" />
            </div>
            <div>
              <p className="text-[15px] font-bold text-[#0F172A]">{t("report_title")}</p>
              <p className="text-[12px] text-[#94A3B8] mt-1">{t("report_subtitle")}</p>
            </div>
          </div>

          {/* stats preview */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { icon: <Star className="w-4 h-4 text-amber-500" />, label: t("report_stat_clues"), key: "clues" },
              { icon: <Users className="w-4 h-4 text-blue-500" />, label: t("report_stat_dialogues"), key: "dialogues" },
              { icon: <Lightbulb className="w-4 h-4 text-purple-500" />, label: t("report_stat_notes"), key: "notes" },
            ].map(item => (
              <div key={item.key} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#F1F5F9] flex flex-col items-center gap-1">
                {item.icon}
                <span className="text-[10px] text-[#94A3B8] text-center">{item.label}</span>
              </div>
            ))}
          </div>

          {/* My suspect input */}
          <div>
            <label className="text-[12px] text-[#64748B] font-medium">{t("report_suspect_label")}</label>
            <div className="flex gap-2 mt-1.5 flex-wrap">
              {characters.filter(c => c.faction !== "detective" && c.faction !== "civilian").map(c => (
                <button key={c.id} onClick={() => setMySuspect(c.name)}
                  className="px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors"
                  style={mySuspect === c.name ? { background: "#0066FF", color: "#fff", borderColor: "#0066FF" } : { color: "#475569", borderColor: "#E2E8F0" }}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <motion.button whileTap={{ scale: 0.95 }} onClick={generate} disabled={generating}
            className="py-3 rounded-xl bg-[#0066FF] text-white text-[14px] font-bold flex items-center justify-center gap-2 disabled:opacity-50">
            <Sparkles className="w-5 h-5" />
            {generating ? t("report_generating") : t("report_generate_btn")}
          </motion.button>
        </>
      )}
    </div>
  );
}
