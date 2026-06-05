"use client";
import { useI18n } from "@/lib/i18n/useI18n";
import { ZH_TO_KEY, useRelationLabel } from "@/components/screens/ContactsScreen";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft, Mic, MicOff, Send, Trash2, Sparkles, Plus,
  Gift, CalendarDays, FileText, AlertCircle, X,
} from "lucide-react";
import { request } from "@/lib/api/request";
import { useEazo } from "@eazo/sdk/react";
import type { Contact } from "@/lib/db/schema/contacts";
import type { Event } from "@/lib/db/schema/events";
import type { Persona } from "@/lib/db/schema/personas";

interface Props { personaId: string; contactId: string; }
type EventType = "note" | "anniversary" | "item" | "incident";

const EVENT_META: Record<EventType, {
  label: string; color: string; bg: string;
  icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}> = {
  note:        { label: "Note",        color: "#0066FF", bg: "#EFF6FF", icon: FileText },
  anniversary: { label: "Anniversary", color: "#D97706", bg: "#FFFBEB", icon: CalendarDays },
  item:        { label: "Item",        color: "#7C3AED", bg: "#F5F3FF", icon: Gift },
  incident:    { label: "Incident",    color: "#059669", bg: "#ECFDF5", icon: AlertCircle },
};

function AudioWave({ active }: { active: boolean }) {
  return (
    <div className="flex items-center gap-0.5 h-4">
      {[0.1, 0.3, 0.5, 0.2, 0.4, 0.7].map((delay, i) => (
        <motion.div key={i} className="w-0.5 rounded-full"
          style={{ backgroundColor: "#0066FF" }}
          animate={active
            ? { height: ["3px", `${6 + Math.random() * 8}px`, "3px"], opacity: [0.5, 1, 0.5] }
            : { height: "3px", opacity: 0.3 }}
          transition={{ duration: 0.5 + delay, repeat: Infinity, delay }}
        />
      ))}
    </div>
  );
}

export function ContactDetailScreen({ personaId, contactId }: Props) {
  const router = useRouter();
  const { t, lang } = useI18n();
  const relLabel = useRelationLabel();
  const getEventLabel = (type: EventType) => ({
    note: t("recordNote"), anniversary: t("recordAnniversary"),
    item: t("recordItem"), incident: t("recordIncident"),
  }[type] ?? type);
  const user = useEazo((s) => s.auth.user);
  const [contact, setContact] = useState<Contact | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [boundPersonas, setBoundPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiHint, setAiHint] = useState("");
  const [loadingHint, setLoadingHint] = useState(false);

  // 录入区状态
  const [showForm, setShowForm] = useState(false);
  const [eventType, setEventType] = useState<EventType>("note");
  const [noteInput, setNoteInput] = useState("");
  const [recording, setRecording] = useState(false);
  const [saving, setSaving] = useState(false);
  const recRef = useRef<{ stop: () => void } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async () => {
    try {
      const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
      const fetcher = (url: string) => isGuest ? fetch(url) : request(url);
      const [cRes, eRes, pRes, bpRes] = await Promise.all([
        fetcher(isGuest ? `/api/demo/contacts/${contactId}` : `/api/contacts/${contactId}`),
        fetcher(isGuest ? `/api/demo/contacts/${contactId}/events` : `/api/contacts/${contactId}/events`),
        fetcher(isGuest ? `/api/demo/personas/${personaId}` : `/api/personas/${personaId}`),
        isGuest ? fetch(`/api/demo/contacts/${contactId}/personas`) : request(`/api/contacts/${contactId}/personas`),
      ]);
      if (cRes.ok) setContact(await cRes.json());
      if (eRes.ok) setEvents(await eRes.json());
      if (pRes.ok) setPersona(await pRes.json());
      if (bpRes.ok) setBoundPersonas(await bpRes.json());
    } finally { setLoading(false); }
  }, [personaId, contactId]);

  useEffect(() => { load(); }, [load]);

  const fetchHint = useCallback(async (evts: Event[], p: Persona | null) => {
    const notes = evts.filter((e) => e.type === "note");
    if (!notes.length || !p) return;
    setLoadingHint(true);
    try {
      const info = [p.alias || p.name, p.occupation, p.city].filter(Boolean).join("，");
      const res = await request("/api/ai/hint", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notes.slice(0, 5).map((n) => n.content), personaInfo: info, lang }),
      });
      if (res.ok) { const d = await res.json(); setAiHint(d.hint || ""); }
    } finally { setLoadingHint(false); }
  }, [lang]);

  useEffect(() => {
    if (events.length && persona) fetchHint(events, persona);
  }, [events, persona, fetchHint]);

  const openForm = () => {
    setShowForm(true);
    setTimeout(() => textareaRef.current?.focus(), 100);
  };

  const toggleRec = () => {
    if (recording) { recRef.current?.stop(); setRecording(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = typeof window !== "undefined" ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null;
    if (!SR) { openForm(); return; }
    const rec = new SR();
    rec.lang = "zh-CN"; rec.continuous = true; rec.interimResults = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      setNoteInput(Array.from(e.results).map((r: any) => r[0].transcript).join(""));
      openForm();
    };
    rec.onerror = () => { setRecording(false); openForm(); };
    rec.onend = () => setRecording(false);
    rec.start();
    recRef.current = rec;
    setRecording(true);
  };

  const submit = async () => {
    if (!noteInput.trim()) return;
    setSaving(true);
    try {
      const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
      const url = isGuest
        ? `/api/demo/contacts/${contactId}/events`
        : `/api/contacts/${contactId}/events`;
      const fetcher = isGuest ? fetch : request;
      const res = await fetcher(url, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: eventType, content: noteInput.trim() }),
      });
      if (res.ok) {
        const created = await res.json();
        setEvents((prev) => [created, ...prev]);
        setNoteInput(""); setShowForm(false);
      }
    } finally { setSaving(false); }
  };

  const deleteEvent = async (id: number) => {
    const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
    const url = isGuest
      ? `/api/demo/contacts/${contactId}/events/${id}`
      : `/api/contacts/${contactId}/events/${id}`;
    const fetcher = isGuest ? fetch : request;
    await fetcher(url, { method: "DELETE" });
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-svh">
      <div className="w-5 h-5 border-2 border-[#0066FF] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="flex flex-col min-h-svh bg-[#F8FAFC]">
      {/* Header */}
      <div className="px-4 pt-5 pb-3 flex items-center justify-between bg-white sticky top-0 z-20 border-b border-[#F1F5F9]">
        <motion.button whileTap={{ scale: 0.95 }}
          onClick={() => router.push(`/personas/${personaId}`)}
          className="flex items-center gap-1.5 text-[13px] font-semibold text-[#475569]">
          <ChevronLeft className="w-4 h-4" />{t("back")}
        </motion.button>
        <span className="text-[14px] font-bold text-[#0F172A]">
          {contact?.name ?? t("contactDetail")}
        </span>
        {/* 语音快捷 */}
        <motion.button whileTap={{ scale: 0.9 }}
          onClick={toggleRec}
          className={`p-2 rounded-full transition-colors ${recording ? "bg-[#0066FF] text-white" : "bg-[#F4F8FC] text-[#475569]"}`}>
          {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </motion.button>
      </div>

      <div className="flex-1 overflow-y-auto pb-24">
        {/* 关系人信息卡 */}
        <div className="mx-4 mt-4 p-4 rounded-2xl bg-white border border-[#F1F5F9] shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              {/* 头像 */}
              <div className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-base flex-shrink-0"
                style={{ backgroundColor: "#0066FF" }}>
                {(contact?.name || "?")[0].toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-[15px] font-bold text-[#0F172A]">{contact?.name}</h3>
                  {contact?.relation && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-[#0066FF]">
                      {relLabel(contact.relation)}
                    </span>
                  )}
                </div>
                {contact?.context && <p className="text-[12px] text-[#475569] mt-0.5">{contact.context}</p>}
                {contact?.company && <p className="text-[11px] text-[#94A3B8] mt-0.5">{contact.company}</p>}
              </div>
            </div>
            <span className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-[#F4F8FC] text-[#475569] flex-shrink-0">
              {events.length} {t("contact_detail_records")}
            </span>
          </div>
          {contact?.tags && (
            <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-[#F1F5F9]">
              {contact.tags.split(",").filter(Boolean).map((t) => (
                <span key={t} className="px-2 py-0.5 rounded-full text-[10px] bg-blue-50 text-[#0066FF]">{t.trim()}</span>
              ))}
            </div>
          )}
          {/* 绑定的所有分身 */}
          {boundPersonas.length > 0 && (
            <div className="mt-3 pt-3 border-t border-[#F1F5F9]">
              <p className="text-[11px] text-[#94A3B8] mb-2">{t("usedPersona")}</p>
              <div className="flex flex-wrap gap-1.5">
                {boundPersonas.map((p) => (
                  <motion.button key={p.id} whileTap={{ scale: 0.95 }}
                    onClick={() => router.push(`/personas/${p.id}`)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                    style={{ color: "#0066FF", borderColor: "#0066FF22", background: "#0066FF0D" }}>
                    {p.alias || p.name}
                  </motion.button>
                ))}
              </div>
            </div>
          )}
          {boundPersonas.length === 0 && persona && (
            <div className="mt-3 pt-3 border-t border-[#F1F5F9] flex items-center gap-2">
              <span className="text-[11px] text-[#94A3B8]">{t("usedPersona")}</span>
              <span className="text-[11px] font-semibold text-[#0066FF]">{persona.alias || persona.name}</span>
            </div>
          )}
        </div>

        {/* {t("aiLogicHint")} */}
        {(loadingHint || aiHint) && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-amber-50 border border-amber-100 flex items-start gap-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold text-amber-700 mb-0.5">{t("aiLogicHint")}</p>
              {loadingHint
                ? <div className="h-3 w-40 bg-amber-200/60 rounded animate-pulse" />
                : <p className="text-[11px] text-amber-800 leading-relaxed">{aiHint}</p>}
            </div>
          </div>
        )}

        {/* 时间线 */}
        <div className="mx-4 mt-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[13px] font-bold text-[#0F172A]">{t("interactionTimeline")}</h4>
            <motion.button whileTap={{ scale: 0.96 }} onClick={openForm}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0066FF] text-white text-[11px] font-semibold">
              {t("addRecord")}
            </motion.button>
          </div>

          {events.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12">
              <div className="w-10 h-10 rounded-2xl bg-[#F4F8FC] flex items-center justify-center">
                <FileText className="w-5 h-5 text-[#CBD5E1]" />
              </div>
              <p className="text-sm text-[#94A3B8]">{t("noRecordsYet")}</p>
              <motion.button whileTap={{ scale: 0.96 }} onClick={openForm}
                className="mt-1 px-4 py-2 rounded-xl bg-[#0066FF] text-white text-[12px] font-semibold">
                {t("cd_add_first_record")}
              </motion.button>
            </div>
          ) : (
            <div className="relative">
              {/* 时间轴线 */}
              <div className="absolute left-[18px] top-2 bottom-2 w-px bg-[#E2E8F0]" />
              <div className="space-y-1">
                {events.map((evt, idx) => {
                  const meta = EVENT_META[evt.type as EventType] ?? EVENT_META.note;
                  const Icon = meta.icon;
                  const dateStr = new Date(evt.createdAt).toLocaleDateString("en-US", {
                    month: "short", day: "numeric",
                  });
                  const timeStr = new Date(evt.createdAt).toLocaleTimeString("en-US", {
                    hour: "2-digit", minute: "2-digit",
                  });
                  return (
                    <motion.div key={evt.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ type: "spring" as const, stiffness: 400, damping: 40, delay: idx * 0.04 }}
                      className="flex gap-3 group">
                      {/* 时间轴节点 */}
                      <div className="flex-shrink-0 w-9 flex flex-col items-center">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center z-10 relative"
                          style={{ backgroundColor: meta.bg, border: `1.5px solid ${meta.color}20` }}>
                          <Icon className="w-4 h-4" style={{ color: meta.color }} />
                        </div>
                      </div>

                      {/* 内容卡片 */}
                      <div className="flex-1 mb-3 bg-white rounded-xl border border-[#F1F5F9] shadow-sm overflow-hidden">
                        {/* 卡头：类型 + 时间 + 删除 */}
                        <div className="flex items-center justify-between px-3 pt-2.5 pb-1.5"
                          style={{ borderBottom: `1.5px solid ${meta.bg}` }}>
                          <span className="text-[10px] font-bold" style={{ color: meta.color }}>
                            {getEventLabel(evt.type as EventType)}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-[#94A3B8] font-mono">
                              {dateStr} {timeStr}
                            </span>
                            <motion.button whileTap={{ scale: 0.88 }}
                              onClick={() => deleteEvent(evt.id)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 text-[#CBD5E1] hover:text-[#EF4444]">
                              <Trash2 className="w-3 h-3" />
                            </motion.button>
                          </div>
                        </div>
                        {/* 正文 */}
                        <p className="px-3 py-2.5 text-[13px] text-[#475569] leading-relaxed">
                          {evt.content}
                        </p>
                        {/* AI 提示 */}
                        {evt.aiHint && (
                          <div className="px-3 pb-2.5 flex items-start gap-1.5">
                            <Sparkles className="w-3 h-3 text-amber-500 flex-shrink-0 mt-0.5" />
                            <p className="text-[10px] text-amber-600 leading-relaxed">{evt.aiHint}</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 录音状态浮条 */}
      <AnimatePresence>
        {recording && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-4 right-4 z-40 flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0066FF] text-white shadow-lg shadow-blue-500/30">
            <AudioWave active />
            <span className="text-[13px] font-semibold flex-1">{t("recording")}</span>
            <motion.button whileTap={{ scale: 0.9 }} onClick={toggleRec}
              className="px-3 py-1 rounded-lg bg-white/20 text-[12px] font-semibold">{t("voiceStop")}</motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* {t("addRecord")}弹窗 */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/20 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
            onClick={() => setShowForm(false)}>
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
              onClick={(e) => e.stopPropagation()}
              drag="y" dragConstraints={{ top: 0 }} dragElastic={0.1}
              onDragEnd={(_, i) => { if (i.offset.y > 80) setShowForm(false); }}
              className="w-full max-w-lg bg-white rounded-t-3xl"
            >
              {/* 把手 */}
              <div className="flex justify-center pt-3 pb-2">
                <div className="w-10 h-1 bg-[#E2E8F0] rounded-full" />
              </div>

              <div className="px-4 pb-5 space-y-4">
                {/* 标题栏 */}
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-bold text-[#0F172A]">{t("addRecord")}</span>
                  <button onClick={() => setShowForm(false)}>
                    <X className="w-4 h-4 text-[#94A3B8]" />
                  </button>
                </div>

                {/* 类型选择 — 图标卡片 */}
                <div className="grid grid-cols-4 gap-2">
                  {(Object.entries(EVENT_META) as [EventType, typeof EVENT_META[EventType]][]).map(([k, m]) => {
                    const Icon = m.icon;
                    const active = eventType === k;
                    return (
                      <motion.button key={k} whileTap={{ scale: 0.93 }}
                        onClick={() => setEventType(k)}
                        className="flex flex-col items-center gap-1.5 py-3 rounded-xl border transition-all"
                        style={active
                          ? { backgroundColor: m.bg, borderColor: m.color + "40" }
                          : { backgroundColor: "#F8FAFC", borderColor: "#E2E8F0" }}>
                        <Icon className="w-4.5 h-4.5" style={{ color: active ? m.color : "#94A3B8", width: 18, height: 18 }} />
                        <span className="text-[10px] font-semibold leading-tight text-center"
                          style={{ color: active ? m.color : "#94A3B8" }}>
                          {getEventLabel(k)}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* 输入区 */}
                <div className="relative">
                  <textarea
                    ref={textareaRef}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder={
                      eventType === "note" ? t("recordNoteLabel") :
                      eventType === "anniversary" ? t("recordAnniversaryLabel") :
                      eventType === "item" ? t("recordItemLabel") :
                      t("recordIncidentLabel")
                    }
                    rows={4}
                    className="w-full p-3.5 rounded-xl border border-[#E2E8F0] focus:outline-none focus:border-[#0066FF] text-base text-[#0F172A] placeholder:text-[#94A3B8] resize-none bg-[#FAFBFC] transition-colors"
                  />
                  {/* 语音录入快捷 */}
                  <motion.button whileTap={{ scale: 0.88 }}
                    onClick={toggleRec}
                    className={`absolute bottom-3 right-3 p-1.5 rounded-full transition-colors ${
                      recording ? "bg-[#0066FF] text-white" : "bg-[#F1F5F9] text-[#94A3B8]"
                    }`}>
                    <Mic className="w-3.5 h-3.5" />
                  </motion.button>
                </div>

                {/* 提交 */}
                <motion.button whileTap={{ scale: 0.97 }}
                  onClick={submit}
                  disabled={!noteInput.trim() || saving}
                  className="w-full h-12 rounded-xl text-[13px] font-semibold flex items-center justify-center gap-2 disabled:opacity-40 shadow-md shadow-blue-500/20"
                  style={{ backgroundColor: EVENT_META[eventType].color, color: "#fff" }}>
                  {saving
                    ? <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                    : <><Send className="w-4 h-4" />{t("saveRecord")}</>}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
