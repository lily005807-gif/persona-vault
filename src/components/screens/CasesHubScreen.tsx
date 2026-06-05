"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, BookOpen, Users, Swords, Clock, ChevronRight, Archive, Sparkles } from "lucide-react";
import { request } from "@/lib/api/request";
import { useEazo } from "@eazo/sdk/react";
import type { Case } from "@/lib/db/schema/cases";

const STATUS_META = {
  active:   { label: "Active",   color: "#0066FF", bg: "bg-blue-50"    },
  solved:   { label: "Solved",   color: "#059669", bg: "bg-emerald-50" },
  archived: { label: "Archived", color: "#94A3B8", bg: "bg-slate-50"   },
};

function CaseCard({ cas, onClick }: { cas: Case & { characterCount?: number }; onClick: () => void }) {
  const meta = STATUS_META[cas.status as keyof typeof STATUS_META] ?? STATUS_META.active;
  return (
    <motion.div
      whileTap={{ scale: 0.975 }}
      onClick={onClick}
      className="mx-4 mb-3 rounded-2xl bg-white border border-[#E8F0FE] shadow-sm overflow-hidden cursor-pointer"
      style={{ boxShadow: "0 2px 12px rgba(0,102,255,0.06)" }}
    >
      {/* top accent */}
      <div className="h-1 w-full" style={{ background: "linear-gradient(90deg,#0066FF,#7C3AED)" }} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.bg}`}
                style={{ color: meta.color }}>{meta.label}</span>
            </div>
            <h3 className="text-[15px] font-bold text-[#0F172A] truncate">{cas.title}</h3>
            {cas.setting && <p className="text-[11px] text-[#94A3B8] mt-0.5 truncate">{cas.setting}</p>}
          </div>
          <ChevronRight className="w-4 h-4 text-[#CBD5E1] flex-shrink-0 mt-1" />
        </div>
        {cas.description && (
          <p className="text-[12px] text-[#475569] leading-relaxed line-clamp-2 mb-2">{cas.description}</p>
        )}
        <div className="flex items-center gap-3 pt-2 border-t border-[#F1F5F9]">
          <div className="flex items-center gap-1 text-[11px] text-[#94A3B8]">
            <Users className="w-3 h-3" />
            <span>{(cas as any).characterCount ?? 0} characters</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-[#94A3B8]">
            <Clock className="w-3 h-3" />
            <span>{new Date(cas.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function NewCaseSheet({ onClose, onCreated }: { onClose: () => void; onCreated: (c: Case) => void }) {
  const [title, setTitle] = useState("");
  const [setting, setSetting] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
      const res = isGuest
        ? await fetch("/api/demo/cases", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, setting, description }) })
        : await request("/api/cases", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, setting, description }) });
      if (res.ok) { onCreated(await res.json()); onClose(); }
    } finally { setSaving(false); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}>
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 400, damping: 40 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-t-3xl px-5 pt-4 pb-8 space-y-4">
        <div className="w-10 h-1 bg-[#E2E8F0] rounded-full mx-auto mb-2" />
        <h2 className="text-[16px] font-bold text-[#0F172A]">New Case</h2>

        <div className="space-y-3">
          <input value={title} onChange={e => setTitle(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleSubmit()}
            placeholder="Case title (e.g. The Venice Affair)"
            className="w-full h-11 px-3 rounded-xl border border-[#E2E8F0] text-[14px] focus:outline-none focus:border-[#0066FF]" />
          <input value={setting} onChange={e => setSetting(e.target.value)}
            placeholder="Setting (e.g. 1920s Shanghai, a luxury cruise...)"
            className="w-full h-11 px-3 rounded-xl border border-[#E2E8F0] text-[14px] focus:outline-none focus:border-[#0066FF]" />
          <textarea value={description} onChange={e => setDescription(e.target.value)}
            placeholder="Brief plot summary..."
            rows={3}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-[14px] focus:outline-none focus:border-[#0066FF] resize-none" />
        </div>

        <motion.button whileTap={{ scale: 0.97 }} onClick={handleSubmit} disabled={!title.trim() || saving}
          className="w-full py-3.5 rounded-xl bg-[#0066FF] text-white text-[14px] font-bold disabled:opacity-40">
          {saving ? "Creating…" : "Create Case"}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

export function CasesHubScreen() {
  const router = useRouter();
  const user = useEazo(s => s.auth.user);
  const [caseList, setCaseList] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);

  const load = useCallback(async () => {
    const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
    try {
      const res = isGuest ? await fetch("/api/demo/cases") : await request("/api/cases");
      if (res.ok) setCaseList(await res.json());
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="flex flex-col min-h-svh bg-[#F8FAFC]">
      {/* Header */}
      <div className="px-4 pt-5 pb-3 flex items-center justify-between bg-white sticky top-0 z-20 border-b border-[#F1F5F9]">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center"
            style={{ background: "linear-gradient(135deg,#0066FF,#7C3AED)" }}>
            <BookOpen className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-[15px] font-bold text-[#0F172A]">Cases</span>
        </div>
        <motion.button whileTap={{ scale: 0.93 }} onClick={() => setShowNew(true)}
          className="w-8 h-8 rounded-full bg-[#0066FF] flex items-center justify-center shadow-md shadow-blue-200">
          <Plus className="w-4 h-4 text-white" />
        </motion.button>
      </div>

      <div className="flex-1 overflow-y-auto pt-4 pb-28">
        {loading ? (
          <div className="space-y-3 px-4">
            {[1,2].map(i => <div key={i} className="h-36 rounded-2xl bg-gray-100 animate-pulse" />)}
          </div>
        ) : caseList.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-20 px-8 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg,#EEF2FF,#F3E8FF)" }}>
              <Swords className="w-8 h-8 text-[#7C3AED]" />
            </div>
            <p className="text-[15px] font-semibold text-[#0F172A]">No cases yet</p>
            <p className="text-[13px] text-[#94A3B8] leading-relaxed">
              Create a case to start managing your LARP session — characters, secrets, and AI-powered interrogation.
            </p>
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setShowNew(true)}
              className="px-6 py-3 rounded-xl bg-[#0066FF] text-white text-[13px] font-bold flex items-center gap-2">
              <Plus className="w-4 h-4" /> Create First Case
            </motion.button>
          </div>
        ) : (
          <AnimatePresence>
            {caseList.map((cas, i) => (
              <motion.div key={cas.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}>
                <CaseCard cas={cas} onClick={() => router.push(`/cases/${cas.id}`)} />
              </motion.div>
            ))}
          </AnimatePresence>
        )}

        {/* AI hint banner */}
        {caseList.length > 0 && (
          <div className="mx-4 mt-2 p-3.5 rounded-xl bg-purple-50 border border-purple-100 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-purple-500 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-purple-700 leading-relaxed">
              Open a case to access AI interrogation practice, motive analysis, and deduction chain.
            </p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showNew && <NewCaseSheet onClose={() => setShowNew(false)} onCreated={c => { setCaseList(p => [c, ...p]); }} />}
      </AnimatePresence>
    </div>
  );
}
