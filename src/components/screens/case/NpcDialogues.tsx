"use client";
"use client";
import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, User, MessageCircle } from "lucide-react";
import { request } from "@/lib/api/request";
import { useI18n } from "@/lib/i18n/useI18n";

interface Character { id: number; name: string; faction: string; }
interface Dialogue { id: number; characterId: number; charName: string; round: number; speaker: string; content: string; note?: string; createdAt: string; }

export function NpcDialogues({ caseId, characters }: { caseId: string; characters: Character[] }) {
  const { t } = useI18n();
  const SPEAKER_META = {
    me:  { label: t("dialogue_me"), color: "#0066FF", align: "right" as const },
    npc: { label: t("dialogue_npc"), color: "#475569", align: "left"  as const },
  };
  const [dialogues, setDialogues] = useState<Dialogue[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChar, setSelectedChar] = useState<number | "all">("all");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ characterId: characters[0]?.id ?? 0, speaker: "me" as "me"|"npc", content: "", note: "" });

  const load = useCallback(async () => {
    const res = await request(`/api/cases/${caseId}/dialogues`);
    if (res.ok) setDialogues(await res.json());
    setLoading(false);
  }, [caseId]);

  useState(() => { load(); });

  const filtered = selectedChar === "all" ? dialogues : dialogues.filter(d => d.characterId === selectedChar);

  // Group by character + round
  const grouped = filtered.reduce<Record<string, Dialogue[]>>((acc, d) => {
    const key = `${d.charName}`;
    (acc[key] = acc[key] || []).push(d);
    return acc;
  }, {});

  const addDialogue = async () => {
    if (!form.content) return;
    const char = characters.find(c => c.id === Number(form.characterId));
    const res = await request(`/api/cases/${caseId}/dialogues`, {
      method: "POST",
      body: JSON.stringify({ ...form, characterId: Number(form.characterId), charName: char?.name ?? "Unknown" }),
    });
    if (res.ok) { await load(); setShowAdd(false); setForm(f => ({ ...f, content: "", note: "" })); }
  };

  const deleteDialogue = async (id: number) => {
    await request(`/api/cases/${caseId}/dialogues`, { method: "DELETE", body: JSON.stringify({ id }) });
    setDialogues(prev => prev.filter(d => d.id !== id));
  };

  return (
    <div className="flex flex-col gap-3 px-4 py-3">
      {/* Character filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {(["all" as const, ...characters.map(c => c.id)]).map(k => {
          const char = k === "all" ? null : characters.find(c => c.id === k);
          const active = selectedChar === k;
          return (
            <motion.button key={k} whileTap={{ scale: 0.94 }} onClick={() => setSelectedChar(k)}
              className="flex-shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors"
              style={active ? { background: "#0066FF", color: "#fff", borderColor: "#0066FF" } : { color: "#64748B", borderColor: "#E2E8F0", background: "#fff" }}>
              {k === "all" ? t("dialogue_all") : char?.name ?? k}
            </motion.button>
          );
        })}
      </div>

      <motion.button whileTap={{ scale: 0.95 }} onClick={() => setShowAdd(true)}
        className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0066FF] text-white text-[13px] font-semibold">
        <Plus className="w-4 h-4" /> 记录对话
      </motion.button>

      {loading ? (
        <div className="flex justify-center py-10"><div className="w-5 h-5 border-2 border-[#0066FF] border-t-transparent rounded-full animate-spin" /></div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <MessageCircle className="w-8 h-8 text-[#CBD5E1]" />
          <p className="text-[13px] text-[#94A3B8]">还没有对话记录</p>
        </div>
      ) : (
        Object.entries(grouped).map(([charName, lines]) => (
          <div key={charName} className="rounded-xl border border-[#F1F5F9] overflow-hidden">
            <div className="px-3 py-2 bg-[#F8FAFC] flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-[#0066FF]" />
              <span className="text-[11px] font-bold text-[#0F172A]">{charName}</span>
              <span className="text-[10px] text-[#94A3B8] ml-auto">{lines.length} 条记录</span>
            </div>
            <div className="flex flex-col gap-2 p-3">
              {lines.map(d => {
                const meta = SPEAKER_META[d.speaker as keyof typeof SPEAKER_META] ?? SPEAKER_META.me;
                return (
                  <div key={d.id} className={`flex gap-2 ${meta.align === "right" ? "flex-row-reverse" : "flex-row"}`}>
                    <div className="max-w-[75%]">
                      <div className="flex items-center gap-1 mb-0.5" style={{ justifyContent: meta.align === "right" ? "flex-end" : "flex-start" }}>
                        <span className="text-[9px] font-bold" style={{ color: meta.color }}>{meta.label}</span>
                      </div>
                      <div className="px-3 py-2 rounded-xl text-[12px] leading-relaxed" style={{
                        background: meta.align === "right" ? "#0066FF" : "#F1F5F9",
                        color: meta.align === "right" ? "#fff" : "#0F172A",
                      }}>
                        {d.content}
                      </div>
                      {d.note && <p className="text-[9px] text-[#94A3B8] mt-0.5 px-1">[{d.note}]</p>}
                    </div>
                    <motion.button whileTap={{ scale: 0.9 }} onClick={() => deleteDialogue(d.id)}
                      className="self-start mt-1 p-1 text-[#E2E8F0] hover:text-red-300 flex-shrink-0">
                      <Trash2 className="w-3 h-3" />
                    </motion.button>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}

      {/* Add sheet */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
            onClick={() => setShowAdd(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-t-2xl p-5 space-y-3">
              <h3 className="text-[15px] font-bold">{t("dialogue_add_title")}</h3>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-[11px] text-[#94A3B8] font-medium">{t("dialogue_npc_label")}</label>
                  <select value={form.characterId} onChange={e => setForm(f => ({ ...f, characterId: Number(e.target.value) }))}
                    className="w-full mt-1 h-10 px-3 rounded-xl border border-[#E2E8F0] text-[13px] bg-white focus:outline-none focus:border-[#0066FF]">
                    {characters.filter(c => c.id !== undefined).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="text-[11px] text-[#94A3B8] font-medium">{t("dialogue_speaker_label")}</label>
                  <div className="flex mt-1 bg-[#F1F5F9] rounded-xl p-0.5">
                    {(["me", "npc"] as const).map(s => (
                      <button key={s} onClick={() => setForm(f => ({ ...f, speaker: s }))}
                        className={`flex-1 py-2 rounded-[10px] text-[11px] font-semibold transition-colors ${form.speaker === s ? "bg-white shadow-sm text-[#0066FF]" : "text-[#94A3B8]"}`}>
                        {s === "me" ? t("dialogue_me") : t("dialogue_npc")}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <textarea value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                placeholder={t("dialogue_content_placeholder")} rows={3}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-[14px] focus:outline-none focus:border-[#0066FF] resize-none" />
              <input value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                placeholder={t("dialogue_note_placeholder")} className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-[13px] focus:outline-none focus:border-[#0066FF]" />
              <div className="flex gap-2 pt-1">
                <motion.button whileTap={{ scale: 0.96 }} onClick={() => setShowAdd(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#F4F8FC] text-[#475569] text-[13px] font-semibold">取消</motion.button>
                <motion.button whileTap={{ scale: 0.96 }} onClick={addDialogue} disabled={!form.content}
                  className="flex-1 py-2.5 rounded-xl bg-[#0066FF] text-white text-[13px] font-semibold disabled:opacity-40">保存</motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
