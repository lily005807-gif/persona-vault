"use client";
import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Sparkles, AlertTriangle, FileText, Clock, Eye, MessageSquare } from "lucide-react";
import { request } from "@/lib/api/request";

const CLUE_TYPES = [
  { key: "evidence",  label: "物证", color: "#EF4444", icon: "🔍" },
  { key: "testimony", label: "证词", color: "#F59E0B", icon: "💬" },
  { key: "timeline",  label: "时间", color: "#3B82F6", icon: "🕐" },
  { key: "behavior",  label: "行为", color: "#8B5CF6", icon: "👁" },
];

interface Clue {
  id: number; type: string; title: string; content: string;
  relatedChar?: string; tags?: string; createdAt: string;
}

export function ClueBoard({ caseId }: { caseId: string }) {
  const [clues, setClues] = useState<Clue[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [form, setForm] = useState({ type: "evidence", title: "", content: "", relatedChar: "" });

  const load = useCallback(async () => {
    const res = await request(`/api/cases/${caseId}/clues`);
    if (res.ok) setClues(await res.json());
    setLoading(false);
  }, [caseId]);

  useState(() => { load(); });

  const addClue = async () => {
    if (!form.title || !form.content) return;
    const res = await request(`/api/cases/${caseId}/clues`, { method: "POST", body: JSON.stringify(form) });
    if (res.ok) { await load(); setShowAdd(false); setForm({ type: "evidence", title: "", content: "", relatedChar: "" }); }
  };

  const deleteClue = async (id: number) => {
    await request(`/api/cases/${caseId}/clues`, { method: "DELETE", body: JSON.stringify({ id }) });
    setClues(prev => prev.filter(c => c.id !== id));
  };

  const analyze = async () => {
    setAnalyzing(true); setAnalysis("");
    const res = await request(`/api/cases/${caseId}/clues/analyze`, { method: "POST", body: JSON.stringify({}) });
    if (res.ok) { const d = await res.json(); setAnalysis(d.analysis ?? ""); }
    setAnalyzing(false);
  };

  const typeMeta = (key: string) => CLUE_TYPES.find(t => t.key === key) ?? CLUE_TYPES[0];

  return (
    <div className="flex flex-col gap-3 px-4 py-3">
      {/* Header actions */}
      <div className="flex gap-2">
        <motion.button whileTap={{ scale: 0.95 }}
          onClick={() => setShowAdd(true)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0066FF] text-white text-[13px] font-semibold">
          <Plus className="w-4 h-4" /> 添加线索
        </motion.button>
        <motion.button whileTap={{ scale: 0.95 }} onClick={analyze} disabled={analyzing || clues.length === 0}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#F4F8FC] text-[#0066FF] text-[13px] font-semibold disabled:opacity-40">
          <Sparkles className="w-4 h-4" /> {analyzing ? "分析中…" : "AI 矛盾分析"}
        </motion.button>
      </div>

      {/* AI Analysis result */}
      <AnimatePresence>
        {analysis && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="p-3.5 rounded-xl bg-amber-50 border border-amber-100">
            <div className="flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wide">AI 分析结果</span>
            </div>
            <p className="text-[12px] text-[#475569] leading-relaxed whitespace-pre-wrap">{analysis}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clue list */}
      {loading ? (
        <div className="flex justify-center py-10"><div className="w-5 h-5 border-2 border-[#0066FF] border-t-transparent rounded-full animate-spin" /></div>
      ) : clues.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <FileText className="w-8 h-8 text-[#CBD5E1]" />
          <p className="text-[13px] text-[#94A3B8]">还没有线索，添加第一条线索开始分析</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {clues.map(clue => {
            const meta = typeMeta(clue.type);
            return (
              <motion.div key={clue.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                className="p-3 rounded-xl bg-white border border-[#F1F5F9] shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="text-base">{meta.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[13px] font-semibold text-[#0F172A]">{clue.title}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded font-bold" style={{ color: meta.color, background: meta.color + "15" }}>{meta.label}</span>
                      </div>
                      <p className="text-[11px] text-[#475569] mt-0.5 line-clamp-2">{clue.content}</p>
                      {clue.relatedChar && <p className="text-[10px] text-[#94A3B8] mt-0.5">关联：{clue.relatedChar}</p>}
                    </div>
                  </div>
                  <motion.button whileTap={{ scale: 0.9 }} onClick={() => deleteClue(clue.id)} className="p-1 text-[#CBD5E1] hover:text-red-400 flex-shrink-0">
                    <Trash2 className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add clue sheet */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
            onClick={() => setShowAdd(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-t-2xl p-5 space-y-3">
              <h3 className="text-[15px] font-bold text-[#0F172A]">添加线索</h3>
              {/* type selector */}
              <div className="flex gap-2">
                {CLUE_TYPES.map(t => (
                  <button key={t.key} onClick={() => setForm(f => ({ ...f, type: t.key }))}
                    className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors"
                    style={form.type === t.key ? { color: t.color, borderColor: t.color, background: t.color + "15" } : { color: "#94A3B8", borderColor: "#E2E8F0" }}>
                    {t.icon} {t.label}
                  </button>
                ))}
              </div>
              <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="线索标题" className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-[14px] focus:outline-none focus:border-[#0066FF]" />
              <textarea value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                placeholder="详细描述这条线索…" rows={3}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-[14px] focus:outline-none focus:border-[#0066FF] resize-none" />
              <input value={form.relatedChar} onChange={e => setForm(f => ({ ...f, relatedChar: e.target.value }))}
                placeholder="关联角色（可选）" className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-[14px] focus:outline-none focus:border-[#0066FF]" />
              <div className="flex gap-2 pt-1">
                <motion.button whileTap={{ scale: 0.96 }} onClick={() => setShowAdd(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#F4F8FC] text-[#475569] text-[13px] font-semibold">取消</motion.button>
                <motion.button whileTap={{ scale: 0.96 }} onClick={addClue}
                  disabled={!form.title || !form.content}
                  className="flex-1 py-2.5 rounded-xl bg-[#0066FF] text-white text-[13px] font-semibold disabled:opacity-40">确认添加</motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
