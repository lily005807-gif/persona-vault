"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useI18n } from "@/lib/i18n/useI18n";
import { ClueBoard } from "@/components/screens/case/ClueBoard";
import { NpcDialogues } from "@/components/screens/case/NpcDialogues";
import { ReasoningNotes } from "@/components/screens/case/ReasoningNotes";
import { PostgameReport } from "@/components/screens/case/PostgameReport";
import {
  ChevronLeft, Plus, Users, Swords, Sparkles, Brain,
  Eye, EyeOff, ChevronRight, Loader2, AlertTriangle, CheckCircle
} from "lucide-react";
import { request } from "@/lib/api/request";
import { useEazo } from "@eazo/sdk/react";
import type { Case } from "@/lib/db/schema/cases";
import type { Character } from "@/lib/db/schema/characters";

const FACTION_COLORS: Record<string, string> = {
  detective: "#0066FF", culprit: "#EF4444", civilian: "#059669",
  suspect: "#D97706", neutral: "#7C3AED", unknown: "#94A3B8",
};

const DEDUCE_MODES = [
  { id: "motives",    label: "Motives",     icon: Brain },
  { id: "info_flow",  label: "Info Flow",   icon: Eye },
  { id: "deduce",     label: "Deduction",   icon: Sparkles },
  { id: "who_dunnit", label: "Who Did It?", icon: AlertTriangle },
];

function CharNode({ char, selected, onClick }: { char: Character; selected: boolean; onClick: () => void }) {
  const color = FACTION_COLORS[(char.faction ?? "unknown").toLowerCase()] ?? "#94A3B8";
  return (
    <motion.div whileTap={{ scale: 0.94 }} onClick={onClick}
      className="flex flex-col items-center gap-1.5 cursor-pointer">
      <div className="relative">
        <div className="w-12 h-12 rounded-full border-2 flex items-center justify-center text-sm font-bold text-white"
          style={{ background: color, borderColor: selected ? "#0F172A" : color,
            boxShadow: selected ? `0 0 0 3px ${color}44` : "none" }}>
          {(char.codeName || char.name)[0].toUpperCase()}
        </div>
        {char.isPlayer === "yes" && (
          <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0066FF] border-2 border-white flex items-center justify-center">
            <span className="text-[7px] text-white font-black">YOU</span>
          </div>
        )}
      </div>
      <span className="text-[9px] text-[#475569] font-medium text-center max-w-[56px] truncate">
        {char.codeName || char.name}
      </span>
      <span className="text-[8px] capitalize font-medium px-1.5 py-0.5 rounded-full"
        style={{ color, background: color + "18" }}>{char.faction ?? "?"}</span>
    </motion.div>
  );
}

function RelationshipEdge({ from, to, relType }: { from: string; to: string; relType: string }) {
  const colors: Record<string, string> = { ally: "#059669", suspect: "#D97706", enemy: "#EF4444", neutral: "#94A3B8", unknown: "#CBD5E1" };
  return (
    <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#F1F5F9]">
      <span className="text-[11px] font-medium text-[#0F172A] truncate max-w-[70px]">{from}</span>
      <div className="flex-1 h-px" style={{ background: colors[relType] ?? "#CBD5E1" }} />
      <span className="text-[9px] capitalize font-bold px-1.5 py-0.5 rounded"
        style={{ color: colors[relType] ?? "#94A3B8", background: (colors[relType] ?? "#94A3B8") + "18" }}>{relType}</span>
      <div className="flex-1 h-px" style={{ background: colors[relType] ?? "#CBD5E1" }} />
      <span className="text-[11px] font-medium text-[#0F172A] truncate max-w-[70px]">{to}</span>
    </div>
  );
}

export function CaseDetailScreen({ caseId }: { caseId: number }) {
  const router = useRouter();
  const user = useEazo(s => s.auth.user);
  const { t } = useI18n();
  const [cas, setCas] = useState<Case | null>(null);
  const [chars, setChars] = useState<Character[]>([]);
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [showSecrets, setShowSecrets] = useState(false);
  const [loading, setLoading] = useState(true);
  const [aiMode, setAiMode] = useState("motives");
  const [aiResult, setAiResult] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [showAddChar, setShowAddChar] = useState(false);
  const [activeTab, setActiveTab] = useState<"graph" | "deduce" | "clues" | "dialogue" | "reasoning" | "report">("graph");

  const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
  const fetch_ = (url: string, opts?: RequestInit) => isGuest ? fetch(url, opts) : request(url, opts);

  const load = useCallback(async () => {
    try {
      const res = await fetch_(`${isGuest ? "/api/demo" : "/api"}/cases/${caseId}`);
      if (!res.ok) return;
      const data = await res.json();
      setCas(data);
      setChars(data.characters ?? []);
    } finally { setLoading(false); }
  }, [caseId]);

  useEffect(() => { load(); }, [load]);

  const runAI = async () => {
    setAiLoading(true); setAiResult("");
    try {
      const lang = typeof window !== "undefined" ? (localStorage.getItem("pv_lang") ?? "en") : "en";
      const res = await fetch_("/api/ai/case-deduce", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId, mode: aiMode, lang }),
      });
      if (res.ok) { const d = await res.json(); setAiResult(d.analysis ?? ""); }
    } finally { setAiLoading(false); }
  };

  // Build relationship edges from characters
  const edges: { from: string; to: string; relType: string }[] = [];
  chars.forEach(c => {
    try {
      const rels = JSON.parse(c.relationships ?? "[]") as { targetId: number; relationType: string }[];
      rels.forEach(r => {
        const target = chars.find(t => t.id === r.targetId);
        if (target) edges.push({ from: c.codeName || c.name, to: target.codeName || target.name, relType: r.relationType ?? "unknown" });
      });
    } catch {}
  });

  if (loading) return (
    <div className="flex items-center justify-center min-h-svh bg-[#F8FAFC]">
      <Loader2 className="w-6 h-6 text-[#0066FF] animate-spin" />
    </div>
  );

  if (!cas) return (
    <div className="flex items-center justify-center min-h-svh bg-[#F8FAFC]">
      <p className="text-[#94A3B8]">Case not found</p>
    </div>
  );

  return (
    <div className="flex flex-col min-h-svh bg-[#F8FAFC]">
      {/* Header */}
      <div className="px-4 pt-5 pb-3 bg-white sticky top-0 z-20 border-b border-[#F1F5F9]">
        <div className="flex items-center gap-2 mb-1">
          <motion.button whileTap={{ scale: 0.93 }} onClick={() => router.back()}
            className="w-8 h-8 rounded-full bg-[#F4F8FC] flex items-center justify-center flex-shrink-0">
            <ChevronLeft className="w-4 h-4 text-[#475569]" />
          </motion.button>
          <div className="flex-1 min-w-0">
            <h1 className="text-[15px] font-bold text-[#0F172A] truncate">{cas.title}</h1>
            {cas.setting && <p className="text-[11px] text-[#94A3B8] truncate">{cas.setting}</p>}
          </div>
          <motion.button whileTap={{ scale: 0.93 }} onClick={() => setShowAddChar(true)}
            className="w-8 h-8 rounded-full bg-[#0066FF] flex items-center justify-center">
            <Plus className="w-4 h-4 text-white" />
          </motion.button>
        </div>
        {/* Tabs — scrollable 6 tabs */}
        <div className="flex overflow-x-auto gap-1 mt-2 pb-0.5">
          {([
            ["graph",    t("case_tab_graph")],
            ["deduce",   t("case_tab_deduce")],
            ["clues",    t("case_tab_clues")],
            ["dialogue", t("case_tab_dialogue")],
            ["reasoning",t("case_tab_reasoning")],
            ["report",   t("case_tab_report")],
          ] as [string, string][]).map(([tab, label]) => (
            <motion.button key={tab} whileTap={{ scale: 0.95 }} onClick={() => setActiveTab(tab as typeof activeTab)}
              className="flex-shrink-0 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors border"
              style={activeTab === tab
                ? { background: "#0066FF", color: "#fff", borderColor: "#0066FF" }
                : { color: "#64748B", borderColor: "#E2E8F0", background: "#fff" }}>
              {label}
            </motion.button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-28">
        {activeTab === "graph" ? (
          <>
            {/* Characters grid */}
            <div className="px-4 pt-4">
              <p className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider mb-3">
                Characters · {chars.length}
              </p>
              {chars.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <Users className="w-8 h-8 text-[#CBD5E1]" />
                  <p className="text-[13px] text-[#94A3B8]">Add characters to start building the case</p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-4 mb-4">
                  {chars.map(c => (
                    <CharNode key={c.id} char={c}
                      selected={selectedChar?.id === c.id}
                      onClick={() => setSelectedChar(p => p?.id === c.id ? null : c)} />
                  ))}
                </div>
              )}
            </div>

            {/* Selected character detail */}
            <AnimatePresence>
              {selectedChar && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
                  className="mx-4 mb-4 rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden shadow-sm">
                  <div className="px-4 pt-3 pb-2 flex items-center justify-between border-b border-[#F1F5F9]">
                    <div>
                      <p className="text-[14px] font-bold text-[#0F172A]">{selectedChar.name}</p>
                      {selectedChar.codeName && <p className="text-[11px] text-[#94A3B8]">{selectedChar.codeName}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <motion.button whileTap={{ scale: 0.93 }} onClick={() => setShowSecrets(p => !p)}
                        className="px-2.5 py-1 rounded-lg bg-[#F4F8FC] flex items-center gap-1 text-[11px] font-medium text-[#475569]">
                        {showSecrets ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {showSecrets ? "Hide" : "Secrets"}
                      </motion.button>
                      <motion.button whileTap={{ scale: 0.93 }}
                        onClick={() => router.push(`/cases/${caseId}/interrogate/${selectedChar.id}`)}
                        className="px-2.5 py-1 rounded-lg bg-[#0066FF] flex items-center gap-1 text-[11px] font-bold text-white">
                        <Swords className="w-3 h-3" /> Interrogate
                      </motion.button>
                    </div>
                  </div>
                  <div className="px-4 py-3 space-y-2 text-[12px]">
                    {selectedChar.publicInfo && (
                      <div>
                        <span className="text-[#94A3B8] font-semibold">Public info: </span>
                        <span className="text-[#0F172A]">{selectedChar.publicInfo}</span>
                      </div>
                    )}
                    {showSecrets && selectedChar.secrets && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="p-2.5 rounded-lg bg-red-50 border border-red-100">
                        <span className="text-red-600 font-semibold text-[11px]">SECRET: </span>
                        <span className="text-red-700">{selectedChar.secrets}</span>
                      </motion.div>
                    )}
                    {selectedChar.objective && (
                      <div>
                        <span className="text-[#94A3B8] font-semibold">Objective: </span>
                        <span className="text-[#0F172A]">{selectedChar.objective}</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Relationship edges */}
            {edges.length > 0 && (
              <div className="px-4 mb-4">
                <p className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider mb-2">Relationships</p>
                <div className="space-y-1.5">
                  {edges.map((e, i) => <RelationshipEdge key={i} {...e} />)}
                </div>
              </div>
            )}

            {/* Go to AI interrogation */}
            {chars.length >= 2 && (
              <div className="mx-4 p-3.5 rounded-xl bg-gradient-to-r from-[#EEF2FF] to-[#F3E8FF] border border-purple-100 flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-bold text-[#7C3AED]">Ready for interrogation?</p>
                  <p className="text-[11px] text-[#94A3B8]">Pick any character and let AI cross-examine you</p>
                </div>
                <motion.button whileTap={{ scale: 0.95 }}
                  onClick={() => selectedChar
                    ? router.push(`/cases/${caseId}/interrogate/${selectedChar.id}`)
                    : setSelectedChar(chars.find(c => c.isPlayer !== "yes") ?? chars[0])}
                  className="px-3 py-2 rounded-xl bg-[#7C3AED] text-white text-[12px] font-bold flex items-center gap-1">
                  <Swords className="w-3.5 h-3.5" /> Start
                </motion.button>
              </div>
            )}
          </>
        ) : (
          /* AI Deduction tab */
          <div className="px-4 pt-4 space-y-4">
            {/* Mode selector */}
            <div className="grid grid-cols-2 gap-2">
              {DEDUCE_MODES.map(m => {
                const Icon = m.icon;
                const active = aiMode === m.id;
                return (
                  <motion.button key={m.id} whileTap={{ scale: 0.97 }}
                    onClick={() => setAiMode(m.id)}
                    className="p-3 rounded-xl border text-left transition-colors"
                    style={{
                      background: active ? "#0066FF" : "#fff",
                      borderColor: active ? "#0066FF" : "#E2E8F0",
                    }}>
                    <Icon className="w-4 h-4 mb-1.5" style={{ color: active ? "#fff" : "#0066FF" }} />
                    <p className="text-[12px] font-bold" style={{ color: active ? "#fff" : "#0F172A" }}>{m.label}</p>
                  </motion.button>
                );
              })}
            </div>

            <motion.button whileTap={{ scale: 0.97 }} onClick={runAI} disabled={aiLoading || chars.length < 2}
              className="w-full py-3.5 rounded-xl text-[14px] font-bold flex items-center justify-center gap-2 disabled:opacity-40"
              style={{ background: "linear-gradient(135deg,#0066FF,#7C3AED)", color: "#fff" }}>
              {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
              {aiLoading ? "Analysing…" : "Run AI Analysis"}
            </motion.button>

            {chars.length < 2 && (
              <p className="text-[12px] text-[#94A3B8] text-center">Add at least 2 characters to run AI analysis</p>
            )}

            {aiResult && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle className="w-4 h-4 text-[#059669]" />
                  <span className="text-[12px] font-bold text-[#0F172A]">
                    {DEDUCE_MODES.find(m => m.id === aiMode)?.label} Analysis
                  </span>
                </div>
                <p className="text-[13px] text-[#475569] leading-relaxed whitespace-pre-wrap">{aiResult}</p>
              </motion.div>
            )}
          </div>
        )}
        {activeTab === "clues" && <ClueBoard caseId={String(caseId)} />}
        {activeTab === "dialogue" && <NpcDialogues caseId={String(caseId)} characters={chars.map(c => ({ id: c.id, name: c.name, faction: c.faction ?? "suspect" }))} />}
        {activeTab === "reasoning" && <ReasoningNotes caseId={String(caseId)} />}
        {activeTab === "report" && <PostgameReport caseId={String(caseId)} caseName={cas?.title ?? "Case"} characters={chars.map(c => ({ id: c.id, name: c.name, faction: c.faction ?? "suspect" }))} />}
      </div>

      {/* Add Character Sheet */}
      <AnimatePresence>
        {showAddChar && (
          <AddCharSheet caseId={caseId} onClose={() => setShowAddChar(false)}
            onAdded={c => { setChars(p => [...p, c]); setShowAddChar(false); }} />
        )}
      </AnimatePresence>
    </div>
  );
}

function AddCharSheet({ caseId, onClose, onAdded }: { caseId: number; onClose: () => void; onAdded: (c: Character) => void }) {
  const [name, setName] = useState("");
  const [codeName, setCodeName] = useState("");
  const [faction, setFaction] = useState("civilian");
  const [isPlayer, setIsPlayer] = useState(false);
  const [publicInfo, setPublicInfo] = useState("");
  const [secrets, setSecrets] = useState("");
  const [objective, setObjective] = useState("");
  const [saving, setSaving] = useState(false);

  const FACTIONS = ["detective", "culprit", "suspect", "civilian", "neutral"];
  const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const body = { name, codeName, faction, isPlayer, publicInfo, secrets, objective };
      const url = isGuest ? `/api/demo/cases/${caseId}/characters` : `/api/cases/${caseId}/characters`;
      const res = isGuest
        ? await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        : await request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) onAdded(await res.json());
    } finally { setSaving(false); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}>
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 400, damping: 40 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-t-3xl px-5 pt-4 pb-8 space-y-3 max-h-[85svh] overflow-y-auto">
        <div className="w-10 h-1 bg-[#E2E8F0] rounded-full mx-auto mb-2" />
        <h2 className="text-[16px] font-bold text-[#0F172A]">Add Character</h2>

        <input value={name} onChange={e => setName(e.target.value)} placeholder="Character name"
          className="w-full h-11 px-3 rounded-xl border border-[#E2E8F0] text-[14px] focus:outline-none focus:border-[#0066FF]" />
        <input value={codeName} onChange={e => setCodeName(e.target.value)} placeholder="Code name / alias (optional)"
          className="w-full h-11 px-3 rounded-xl border border-[#E2E8F0] text-[14px] focus:outline-none focus:border-[#0066FF]" />

        {/* Faction */}
        <div>
          <p className="text-[11px] text-[#94A3B8] font-semibold mb-1.5">Faction</p>
          <div className="flex flex-wrap gap-1.5">
            {FACTIONS.map(f => (
              <motion.button key={f} whileTap={{ scale: 0.95 }} onClick={() => setFaction(f)}
                className="px-3 py-1.5 rounded-full text-[11px] font-semibold capitalize border transition-colors"
                style={{
                  background: faction === f ? FACTION_COLORS[f] ?? "#0066FF" : "#F4F8FC",
                  color: faction === f ? "#fff" : "#475569",
                  borderColor: faction === f ? FACTION_COLORS[f] ?? "#0066FF" : "#E2E8F0",
                }}>{f}</motion.button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <div onClick={() => setIsPlayer(p => !p)}
            className={`w-11 h-6 rounded-full flex items-center px-0.5 transition-colors ${isPlayer ? "bg-[#0066FF]" : "bg-[#E2E8F0]"}`}>
            <motion.div animate={{ x: isPlayer ? 20 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 40 }}
              className="w-5 h-5 rounded-full bg-white shadow-sm" />
          </div>
          <span className="text-[13px] text-[#0F172A] font-medium">I play this character</span>
        </label>

        <textarea value={publicInfo} onChange={e => setPublicInfo(e.target.value)}
          placeholder="Public info (everyone knows this)" rows={2}
          className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-[13px] focus:outline-none focus:border-[#0066FF] resize-none" />
        <textarea value={secrets} onChange={e => setSecrets(e.target.value)}
          placeholder="Private secrets (only this character knows)" rows={2}
          className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-[13px] focus:outline-none focus:border-[#0066FF] resize-none bg-red-50" />
        <textarea value={objective} onChange={e => setObjective(e.target.value)}
          placeholder="Goal in this session" rows={1}
          className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-[13px] focus:outline-none focus:border-[#0066FF] resize-none" />

        <motion.button whileTap={{ scale: 0.97 }} onClick={save} disabled={!name.trim() || saving}
          className="w-full py-3.5 rounded-xl bg-[#0066FF] text-white text-[14px] font-bold disabled:opacity-40">
          {saving ? "Saving…" : "Add Character"}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}
