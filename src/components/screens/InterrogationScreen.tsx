"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, Send, Mic, MicOff, Swords, AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { request } from "@/lib/api/request";
import { useEazo } from "@eazo/sdk/react";
import type { Character } from "@/lib/db/schema/characters";
import type { Case } from "@/lib/db/schema/cases";

interface Message { role: "user" | "assistant"; content: string; }

const FACTION_COLORS: Record<string, string> = {
  detective: "#0066FF", culprit: "#EF4444", civilian: "#059669",
  suspect: "#D97706", neutral: "#7C3AED", unknown: "#94A3B8",
};

export function InterrogationScreen({ caseId, interrogatorId }: { caseId: number; interrogatorId: number }) {
  const router = useRouter();
  const user = useEazo(s => s.auth.user);
  const [cas, setCas] = useState<Case | null>(null);
  const [interrogator, setInterrogator] = useState<Character | null>(null);
  const [playerChar, setPlayerChar] = useState<Character | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<any>(null);

  const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
  const fetch_ = (url: string, opts?: RequestInit) => isGuest ? fetch(url, opts) : request(url, opts);

  const load = useCallback(async () => {
    try {
      const res = await fetch_(`${isGuest ? "/api/demo" : "/api"}/cases/${caseId}`);
      if (!res.ok) return;
      const data = await res.json();
      setCas(data);
      const chars: Character[] = data.characters ?? [];
      const intr = chars.find(c => c.id === interrogatorId);
      const player = chars.find(c => c.isPlayer === "yes") ?? chars.find(c => c.id !== interrogatorId);
      setInterrogator(intr ?? null);
      setPlayerChar(player ?? null);

      // Opening line from the interrogator
      if (intr) {
        setMessages([{
          role: "assistant",
          content: `[${intr.codeName || intr.name}]: You have 5 minutes. I suggest you use them wisely. Where were you when it happened?`,
        }]);
      }
    } finally { setLoading(false); }
  }, [caseId, interrogatorId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || sending || !interrogator || !playerChar || !cas) return;
    const newMessages: Message[] = [...messages, { role: "user", content: msg }];
    setMessages(newMessages);
    setInput("");
    setSending(true);
    try {
      const lang = typeof window !== "undefined" ? (localStorage.getItem("pv_lang") ?? "en") : "en";
      const history = newMessages.slice(-10).map(m => ({ role: m.role, content: m.content }));
      const res = await fetch_("/api/ai/interrogate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId, interrogatorCharId: interrogator.id,
          playerCharId: playerChar.id, message: msg,
          history: history.slice(0, -1), lang,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setMessages(p => [...p, { role: "assistant", content: `[${interrogator.codeName || interrogator.name}]: ${d.reply}` }]);
      }
    } finally { setSending(false); }
  };

  const toggleRec = () => {
    if (recording) { recRef.current?.stop(); setRecording(false); return; }
    const SR = (typeof window !== "undefined") ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null;
    if (!SR) { alert("Voice input not supported in this browser."); return; }
    const rec: any = new SR();
    rec.continuous = false; rec.interimResults = false;
    rec.onresult = (e: any) => { const t = e.results[0]?.[0]?.transcript ?? ""; if (t) send(t); };
    rec.onend = () => setRecording(false);
    rec.start(); recRef.current = rec; setRecording(true);
  };

  const factionColor = FACTION_COLORS[(interrogator?.faction ?? "unknown").toLowerCase()] ?? "#94A3B8";

  if (loading) return (
    <div className="flex items-center justify-center min-h-svh bg-[#0F172A]">
      <Loader2 className="w-6 h-6 text-white animate-spin" />
    </div>
  );

  return (
    <div className="flex flex-col min-h-svh" style={{ background: "#0F172A" }}>
      {/* Header */}
      <div className="px-4 pt-5 pb-3 flex items-center gap-3 border-b border-white/10">
        <motion.button whileTap={{ scale: 0.93 }} onClick={() => router.back()}
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
          <ChevronLeft className="w-4 h-4 text-white" />
        </motion.button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
              style={{ background: factionColor, borderColor: factionColor + "80" }}>
              {(interrogator?.codeName || interrogator?.name || "?")[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-white truncate">
                {interrogator?.name}{interrogator?.codeName ? ` · ${interrogator.codeName}` : ""}
              </p>
              <p className="text-[10px] capitalize" style={{ color: factionColor }}>{interrogator?.faction ?? "unknown"}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
          <span className="text-[10px] text-red-400 font-semibold uppercase tracking-wider">Interrogation</span>
        </div>
      </div>

      {/* You are playing */}
      {playerChar && (
        <div className="px-4 py-2 bg-white/5 border-b border-white/5">
          <p className="text-[10px] text-white/40">
            You are playing: <span className="text-white/70 font-semibold">{playerChar.name}{playerChar.codeName ? ` (${playerChar.codeName})` : ""}</span>
          </p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.map((msg, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
              msg.role === "user"
                ? "bg-[#0066FF] text-white rounded-br-md"
                : "bg-white/10 text-white/90 rounded-bl-md border border-white/10"
            }`}>
              {msg.content}
            </div>
          </motion.div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-white/10 border border-white/10 px-4 py-2.5 rounded-2xl rounded-bl-md flex items-center gap-1.5">
              {[0,1,2].map(i => (
                <motion.div key={i} className="w-1.5 h-1.5 rounded-full bg-white/50"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.2 }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Tips */}
      <div className="px-4 py-2 bg-amber-900/20 border-t border-amber-700/20">
        <p className="text-[10px] text-amber-400/80 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 flex-shrink-0" />
          Don't reveal your secrets. Watch for inconsistencies in their questions.
        </p>
      </div>

      {/* Input bar */}
      <div className="px-4 py-3 border-t border-white/10 flex items-center gap-2"
        style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}>
        <div className="flex-1 flex items-center gap-2 bg-white/10 border border-white/15 rounded-2xl px-3.5 py-2.5">
          <input value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
            placeholder="Your response…"
            className="flex-1 bg-transparent text-white text-[13px] placeholder:text-white/30 focus:outline-none" />
          <motion.button whileTap={{ scale: 0.9 }} onClick={toggleRec}
            className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: recording ? "#EF4444" : "rgba(255,255,255,0.15)" }}>
            {recording ? <MicOff className="w-3.5 h-3.5 text-white" /> : <Mic className="w-3.5 h-3.5 text-white/70" />}
          </motion.button>
        </div>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => send()}
          disabled={!input.trim() || sending}
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 disabled:opacity-30"
          style={{ background: "#0066FF" }}>
          <Send className="w-4 h-4 text-white" />
        </motion.button>
      </div>
    </div>
  );
}
