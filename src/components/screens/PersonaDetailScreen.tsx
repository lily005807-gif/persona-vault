"use client";
import { useI18n } from "@/lib/i18n/useI18n";
import { useRelationLabel } from "@/components/screens/ContactsScreen";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { memory } from "@eazo/sdk";
import {
  ChevronLeft,
  Plus,
  ChevronRight,
  Check,
  Pencil,
  Trash2,
  Shield,
  Download,
  Share2,
  X,
} from "lucide-react";
import { request } from "@/lib/api/request";
import { useEazo } from "@eazo/sdk/react";
import type { Persona } from "@/lib/db/schema/personas";
import type { Contact } from "@/lib/db/schema/contacts";

// Type meta is resolved dynamically in the component using t()
const TYPE_META_STATIC: Record<string, { color: string; bg: string; border: string; key: string }> = {
  daily:  { key: "hub_seg_daily",  color: "#0066FF", bg: "bg-blue-50",    border: "border-blue-100" },
  dating: { key: "hub_seg_dating", color: "#D97706", bg: "bg-amber-50",   border: "border-amber-100" },
  larp:   { key: "hub_seg_larp",   color: "#7C3AED", bg: "bg-purple-50",  border: "border-purple-100" },
  work:   { key: "hub_seg_work",   color: "#059669", bg: "bg-emerald-50", border: "border-emerald-100" },
  other:  { key: "hub_seg_other",  color: "#475569", bg: "bg-slate-50",   border: "border-slate-100" },
};

function FieldRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex justify-between items-start text-xs py-1.5 border-b border-slate-100 dark:border-[#334155] last:border-0">
      <span className="text-[#94A3B8] w-20 flex-shrink-0">{label}</span>
      <span className="font-medium text-[#475569] dark:text-[#94A3B8] text-right flex-1">{value}</span>
    </div>
  );
}

interface Props {
  personaId: string;
}

export function PersonaDetailScreen({ personaId }: Props) {
  const router = useRouter();
  const { t } = useI18n();
  const relLabel = useRelationLabel();
  const user = useEazo((s) => s.auth.user);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showIdCard, setShowIdCard] = useState(false);
  const [idCardSvg, setIdCardSvg] = useState<string | null>(null);
  const [cardPng, setCardPng] = useState<string | null>(null);
  const [cardLoading, setCardLoading] = useState(false);
  const [showBindContact, setShowBindContact] = useState(false);
  const [allContacts, setAllContacts] = useState<Contact[]>([]);
  const [bindSearch, setBindSearch] = useState("");

  const load = useCallback(async () => {
    const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
    if (!user && !isGuest) return;
    try {
      const base = isGuest ? "/api/demo" : "/api";
      const fetcher = (url: string) => isGuest ? fetch(url) : request(url);
      const [pRes, cRes] = await Promise.all([
        fetcher(`${base}/personas/${personaId}`),
        fetcher(`${base}/personas/${personaId}/contacts`),
      ]);
      if (pRes.ok) setPersona(await pRes.json());
      if (cRes.ok) setContacts(await cRes.json());
    } finally {
      setLoading(false);
    }
  }, [user, personaId]);

  useEffect(() => { load(); }, [load]);

  const loadAllContacts = async () => {
    const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
    const res = isGuest ? await fetch("/api/demo/contacts") : await request("/api/contacts");
    if (res.ok) setAllContacts(await res.json());
  };

  const handleBindContact = async (contactId: number) => {
    const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
    if (isGuest) { setShowBindContact(false); return; }
    await request(`/api/personas/${personaId}/contacts`, {
      method: "POST",
      body: JSON.stringify({ contactId }),
    });
    await load();
    setShowBindContact(false);
    setBindSearch("");
  };

  const handleExportCard = async () => {
    setShowIdCard(true);
  };

  const handleDownloadCard = async () => {
    const el = document.getElementById("persona-id-card-export");
    if (!el) return;
    setCardLoading(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(el, { scale: 3, useCORS: true, backgroundColor: "#F5EDDA" });
      const dataUrl = canvas.toDataURL("image/png");
      setCardPng(dataUrl);
      // 浏览器端也触发下载
      const link = document.createElement("a");
      link.download = `${persona?.alias || persona?.name || "persona"}-card.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally { setCardLoading(false); }
  };

  // keep old svg logic for compat but no longer used
  const handleDownloadCardSvg = () => {
    if (!idCardSvg) return;
    const blob = new Blob([idCardSvg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `persona-${personaId}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async () => {
    const name = persona?.alias || persona?.name || "unknown";
    await request(`/api/personas/${personaId}`, { method: "DELETE" });
    memory
      .reportAction({
        content: `User deleted persona: "${name}"`,
        event_type: "delete",
        page: "persona-detail",
        metadata: { type: "delete_persona", persona_id: Number(personaId) },
      })
      .catch(() => {});
    router.push("/");
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-svh">
        <div className="px-5 pt-6 pb-3 flex items-center gap-2 bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-md sticky top-0 z-20 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <div className="h-4 w-16 bg-gray-200 dark:bg-[#334155] rounded animate-pulse" />
        </div>
        <div className="px-5 pt-4 space-y-4">
          <div className="h-40 rounded-2xl bg-gray-200 dark:bg-[#1E293B] animate-pulse" />
          <div className="h-64 rounded-2xl bg-gray-200 dark:bg-[#1E293B] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!persona) {
    return (
      <div className="flex flex-col items-center justify-center min-h-svh gap-4 px-6">
        <Shield className="w-10 h-10 text-[#94A3B8]" />
        <p className="text-sm text-[#475569]">{t("detail_not_found")}</p>
        <motion.button whileTap={{ scale: 0.97 }} onClick={() => router.push("/")} className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-sm font-semibold">
          {t("detail_back_list")}
        </motion.button>
      </div>
    );
  }

  const m = TYPE_META_STATIC[persona.type] ?? TYPE_META_STATIC.other;
  const typeLabel = t(m.key as never);

  return (
    <div className="flex flex-col min-h-svh pb-24 md:pb-8">
      {/* Header */}
      <div className="px-5 pt-6 pb-3 flex justify-between items-center bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-md sticky top-0 z-20 border-b border-[#E2E8F0] dark:border-[#1E293B]">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => router.push("/")}
          className="flex items-center gap-1.5 text-xs font-bold text-[#475569] hover:text-[#0066FF] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{t("detail_persona_back")}</span>
        </motion.button>
        <span className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          分身档案：{persona.alias || persona.name}
        </span>
        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => router.push(`/personas/${personaId}/edit`)}
            className="text-xs font-bold text-[#0066FF]"
          >
            <Pencil className="w-4 h-4" />
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowDeleteConfirm(true)}
            className="text-xs font-bold text-[#EF4444]"
          >
            <Trash2 className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      <div className="flex-1 px-5 pt-4 space-y-5">
        {/* Identity Card */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {persona.alias ? `${persona.occupation ? persona.occupation + " - " : ""}${persona.alias}` : persona.name}
              </h2>
              <span className="text-[11px] font-mono text-[#94A3B8]">
                {t("detail_type_label")}：{typeLabel}
              </span>
            </div>
            {persona.badge && (
              <span className="px-2.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-600 border border-amber-100">
                {persona.badge}
              </span>
            )}
          </div>
          <div className="space-y-0 border-t border-slate-100 dark:border-[#334155] pt-3">
            <FieldRow label={t("detail_field_real")} value={persona.name} />
            <FieldRow label={t("detail_field_alias")} value={persona.alias} />
            <FieldRow label={t("detail_field_occ")} value={persona.occupation} />
            <FieldRow label={t("detail_field_city")} value={persona.city} />
            <FieldRow label={t("detail_field_age")} value={persona.age} />
            {persona.type === "larp" && (
              <>
                <FieldRow label={t("detail_field_faction")} value={persona.faction} />
                <FieldRow label={t("detail_field_personality")} value={persona.personality} />
              </>
            )}
            {persona.backstory && (
              <div className="pt-2">
                <p className="text-[10px] text-[#94A3B8] mb-1">{t("detail_backstory")}</p>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed bg-slate-50 dark:bg-[#0F172A] p-2.5 rounded-lg">
                  {persona.backstory}
                </p>
              </div>
            )}
            {/* 身份卡入口 */}
            <motion.button whileTap={{ scale: 0.96 }} onClick={handleExportCard}
              className="mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
              <Share2 className="w-3.5 h-3.5" />
              {t("cardPreview")}
            </motion.button>
          </div>
        </div>

        {/* Contacts Timeline */}
        <div>
          <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
              {t("detail_caliber_chain")} ({contacts.length})
            </h3>
            <div className="flex items-center gap-2">
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => { setShowBindContact(true); loadAllContacts(); }}
                className="text-[10px] text-[#475569] font-semibold border border-[#E2E8F0] px-2 py-0.5 rounded-lg">
                {t("detail_bind_existing")}
              </motion.button>
              <span className="text-[10px] text-[#0066FF] font-semibold">{t("detail_caliber_locked")}</span>
            </div>
          </div>

          {contacts.length === 0 ? (
            <div className="py-8 flex flex-col items-center gap-2 text-center border border-dashed border-[#E2E8F0] dark:border-[#334155] rounded-2xl">
              <p className="text-sm text-[#94A3B8]">{t("noContactsEmpty")}记录</p>
              <p className="text-xs text-[#94A3B8]">添加与这个身份接触过的人</p>
            </div>
          ) : (
            <div className="relative pl-6">
              {/* Vertical timeline line */}
              <div className="absolute left-[9px] top-2 bottom-2 w-[2px] bg-gradient-to-b from-[#0066FF] via-[#06B6D4] to-[#E2E8F0] rounded-full" />
              <div className="space-y-4">
                {contacts.map((contact, i) => {
                  const timeAgo = new Date(contact.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });
                  return (
                    <motion.div
                      key={contact.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ type: "spring" as const, stiffness: 400, damping: 40, delay: i * 0.07 }}
                      className="relative rounded-xl p-4 border border-blue-100 dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-sm"
                    >
                      {/* Timeline dot */}
                      <div className="absolute -left-[22px] top-5 w-3.5 h-3.5 rounded-full bg-white dark:bg-[#0F172A] border-2 border-[#0066FF] flex items-center justify-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0066FF]" />
                      </div>

                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                            {contact.name}
                            {contact.relation && <span className="font-normal text-[#94A3B8]"> ({relLabel(contact.relation)})</span>}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#94A3B8]">{timeAgo}</span>
                      </div>

                      <div className="flex justify-between items-center border-b border-dashed border-slate-100 dark:border-[#334155] pb-2 mb-2">
                        <span className="text-[10px] text-[#94A3B8] tracking-wider uppercase font-mono">
                          ID: {String(contact.id).padStart(3, "0")}
                        </span>
                        <span className="flex items-center text-[10px] text-emerald-600 gap-0.5">
                          <Check className="w-3 h-3" />
                          {t("detail_caliber_verified")}
                        </span>
                      </div>

                      {contact.context && (
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed bg-amber-50/20 dark:bg-amber-900/10 p-2 rounded border border-amber-100/40">
                          <strong>{t("detail_meet_scene")}：</strong>{contact.context}
                        </p>
                      )}

                      <div className="mt-3 flex justify-end">
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => router.push(`/personas/${personaId}/contacts/${contact.id}`)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-[#0066FF] bg-blue-50/50 hover:bg-blue-50 px-3 py-1 rounded-full border border-blue-100 transition-colors"
                        >
                          {t("detail_manage_caliber")}
                          <ChevronRight className="w-3 h-3" />
                        </motion.button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="px-5 mt-6">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => router.push(`/personas/${personaId}/contacts/new`)}
          className="w-full h-12 bg-[#0066FF] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/10"
        >
          <Plus className="w-4 h-4" />
          {t("detail_add_record")}
        </motion.button>
      </div>

      {/* 身份卡预览弹层 */}
      <AnimatePresence>
        {showIdCard && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-5"
            onClick={() => setShowIdCard(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 16 }}
              transition={{ type: "spring" as const, stiffness: 420, damping: 36 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md flex flex-col px-2">

              {/* ── ID Card ── */}
              {persona && (() => {
                const meta = TYPE_META_STATIC[persona.type] ?? TYPE_META_STATIC["daily"];
                const typeLabel = t(meta.key as Parameters<typeof t>[0]);
                const dossierNo = `DS-${String(persona.id).padStart(4, "0")}`;
                const fields = [
                  persona.occupation && { label: "Occupation", value: persona.occupation },
                  persona.city       && { label: "Location",   value: persona.city },
                  persona.age        && { label: "Age",        value: `${persona.age} y.o.` },
                  persona.badge      && { label: "Level",      value: persona.badge },
                  persona.faction    && { label: "Faction",    value: persona.faction },
                ].filter(Boolean) as { label: string; value: string }[];

                return (
                  <div id="persona-id-card-export"
                    className="relative rounded-2xl overflow-hidden shadow-2xl"
                    style={{ background: "#F5EDDA", fontFamily: "monospace" }}>

                    {/* punch holes row */}
                    <div className="flex justify-center gap-3 py-2.5" style={{ background: "#EDE0C4" }}>
                      {Array.from({ length: 9 }).map((_, i) => (
                        <div key={i} className="w-2.5 h-2.5 rounded-full" style={{ background: "#C4A882" }} />
                      ))}
                    </div>

                    {/* header bar */}
                    <div className="px-4 py-2.5 flex items-center justify-between" style={{ background: meta.color }}>
                      <span className="text-white text-[10px] font-bold tracking-widest uppercase">{typeLabel} · PERSONA VAULT</span>
                      <span className="text-white/80 text-[9px] font-mono">DOSSIER NO. {dossierNo}</span>
                    </div>

                    {/* CLASSIFIED watermark */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
                      style={{ zIndex: 0 }}>
                      <span className="text-[48px] font-black tracking-widest opacity-[0.04] rotate-[-28deg]"
                        style={{ color: "#8B0000" }}>CLASSIFIED</span>
                    </div>

                    {/* body */}
                    <div className="relative z-10 px-4 pt-4 pb-5 space-y-3">
                      {/* code name */}
                      <div>
                        <div className="text-[8px] tracking-widest text-[#8B6914] mb-0.5 font-bold">CODE NAME</div>
                        <div className="text-[22px] font-black tracking-tight" style={{ color: "#2C1810" }}>
                          {persona.alias || persona.name}
                        </div>
                      </div>

                      {/* 2-col fields */}
                      {fields.length > 0 && (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-b py-2.5" style={{ borderColor: "#C4A882" }}>
                          {fields.map(f => (
                            <div key={f.label}>
                              <div className="text-[7px] tracking-widest text-[#8B6914] font-bold mb-0.5">{f.label}</div>
                              <div className="text-[11px] font-semibold truncate" style={{ color: "#2C1810" }}>{f.value}</div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* backstory */}
                      {persona.backstory && (
                        <div>
                          <div className="text-[7px] tracking-widest text-[#8B6914] font-bold mb-1">PERSONA NOTES</div>
                          <div className="text-[10px] leading-relaxed italic border-l-2 pl-2.5"
                            style={{ color: "#5C3D1A", borderColor: meta.color }}>
                            "{persona.backstory.slice(0, 120)}{persona.backstory.length > 120 ? '…' : ''}"
                          </div>
                        </div>
                      )}

                      {/* footer brand */}
                      <div className="text-[7px] text-right tracking-widest mt-1" style={{ color: "#B8965A" }}>
                        PERSONA VAULT SYSTEM · CLASSIFIED
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* action buttons */}
              <div className="flex gap-2 mt-3">
                <motion.button whileTap={{ scale: 0.96 }}
                  onClick={() => setShowIdCard(false)}
                  className="flex-1 py-3 rounded-xl text-[13px] font-semibold"
                  style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.25)" }}>
                  {t("close")}
                </motion.button>
                <motion.button whileTap={{ scale: 0.96 }}
                  onClick={handleDownloadCard}
                  disabled={cardLoading}
                  className="flex-[2] py-3 rounded-xl text-[13px] font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                  style={{ background: "#fff", color: "#0F172A" }}>
                  <Download className="w-4 h-4" />
                  {cardLoading ? t("saving") : t("downloadPng")}
                </motion.button>
              </div>

              {/* 生成后展示 PNG 供长按保存 */}
              {cardPng && (
                <div className="mt-3 flex flex-col items-center gap-1.5">
                  <img src={cardPng} alt="persona card"
                    className="w-full rounded-xl border border-white/20"
                    style={{ touchAction: "manipulation" }} />
                  <p className="text-[11px] text-white/60">
                    {t("longPressSave")}
                  </p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bind Existing Contact */}
      <AnimatePresence>
        {showBindContact && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
            onClick={() => setShowBindContact(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg bg-white dark:bg-[#1E293B] rounded-t-2xl flex flex-col"
              style={{ maxHeight: "70svh" }}>
              <div className="px-5 pt-4 pb-3 border-b border-[#F1F5F9] dark:border-[#334155] flex-shrink-0">
                <p className="text-[14px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">{t("detail_bind_existing")}</p>
                <input value={bindSearch} onChange={e => setBindSearch(e.target.value)}
                  placeholder={t("search")}
                  className="mt-2 w-full h-9 px-3 rounded-xl border border-[#E2E8F0] text-[13px] bg-[#F8FAFC] focus:outline-none focus:border-[#0066FF]"
                  autoFocus
                />
              </div>
              <div className="overflow-y-auto flex-1">
                {allContacts
                  .filter(c => !contacts.find(cc => cc.id === c.id))
                  .filter(c => !bindSearch || c.name.toLowerCase().includes(bindSearch.toLowerCase()))
                  .map(c => (
                    <motion.button key={c.id} whileTap={{ scale: 0.98 }}
                      onClick={() => handleBindContact(c.id)}
                      className="w-full flex items-center gap-3 px-5 py-3 border-b border-[#F8FAFC] text-left hover:bg-[#F8FAFC]">
                      <div className="w-8 h-8 rounded-full bg-[#0066FF] flex items-center justify-center text-white text-[12px] font-bold flex-shrink-0">
                        {c.name[0]?.toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{c.name}</p>
                        {c.relation && <p className="text-[11px] text-[#94A3B8]">{c.relation}</p>}
                      </div>
                    </motion.button>
                  ))}
                {allContacts.filter(c => !contacts.find(cc => cc.id === c.id)).length === 0 && (
                  <p className="text-[13px] text-[#94A3B8] text-center py-8">{t("detail_no_contacts_to_bind")}</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirm Dialog */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-white/10 dark:bg-black/20 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
            onClick={() => setShowDeleteConfirm(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white dark:bg-[#1E293B] rounded-t-2xl p-6 space-y-4"
            >
              <div className="w-10 h-1 bg-[#E2E8F0] rounded-full mx-auto" />
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] text-center">
                {t("hub_delete_confirm")}「{persona.alias || persona.name}」？
              </p>
              <p className="text-xs text-[#94A3B8] text-center">{t("detail_delete_warning")}</p>
              <motion.button whileTap={{ scale: 0.97 }} onClick={handleDelete} className="w-full py-3 rounded-xl bg-[#EF4444] text-white text-sm font-semibold">
                {t("confirm_delete")}
              </motion.button>
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setShowDeleteConfirm(false)} className="w-full py-3 rounded-xl bg-[#F4F8FC] dark:bg-[#334155] text-[#0F172A] dark:text-[#F1F5F9] text-sm font-semibold">
                {t("cancel")}
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
