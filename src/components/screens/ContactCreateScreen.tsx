"use client";
import { useI18n } from "@/lib/i18n/useI18n";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronDown, ChevronUp, Loader2, Plus } from "lucide-react";
import { request } from "@/lib/api/request";
import { memory } from "@eazo/sdk";

interface Props { personaId: string; }

const PRESET_RELATION_KEYS = ["friend","colleague","family","dating","client","stranger"];
const RELATION_LABEL_KEYS: Record<string,string> = {
  friend:"contacts_friends", colleague:"contacts_colleagues", family:"contacts_family",
  dating:"contacts_date", client:"contacts_add_new", stranger:"contacts_strangers"
};
const inputCls = "w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#334155] focus:outline-none focus:border-[#0066FF] text-base bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] transition-colors";
const labelCls = "text-xs font-semibold text-[#475569] dark:text-[#94A3B8] block mb-1.5";

export function ContactCreateScreen({ personaId }: Props) {
  const router = useRouter();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("friend");
  const [customRelation, setCustomRelation] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [context, setContext] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [city, setCity] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const finalRelation = showCustomInput ? customRelation.trim() || "other" : relation;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        const tag = (e.target as HTMLElement).tagName;
        if (tag !== "TEXTAREA") save();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await request(`/api/contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(), relation: finalRelation,
          context: context.trim() || null,
          phone: phone.trim() || null,
          company: company.trim() || null,
          city: city.trim() || null,
          tags: tags.trim() || null,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        if (personaId) {
          await request(`/api/personas/${personaId}/contacts`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contactId: created.id }),
          }).catch(() => {});
        }
        memory.reportAction({
          content: `User added contact: "${name}"`,
          event_type: "create", page: "contact-create",
          metadata: { type: "create_contact", contact_id: created.id },
        }).catch(() => {});
        if (personaId) router.push(`/personas/${personaId}`);
        else router.push("/contacts");
      }
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-white/10 dark:bg-black/20 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
      <motion.div
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring" as const, stiffness: 380, damping: 38 }}
        drag="y" dragConstraints={{ top: 0 }} dragElastic={0.15}
        onDragEnd={(_, info) => { if (info.offset.y > 120 || info.velocity.y > 500) router.back(); }}
        className="w-full max-w-lg bg-white dark:bg-[#1E293B] rounded-t-3xl md:rounded-3xl flex flex-col max-h-[92svh]"
      >
        <div className="flex-shrink-0 pt-3 px-5 pb-3 flex items-center justify-between relative">
          <div className="w-10 h-1 bg-[#E2E8F0] rounded-full absolute left-1/2 -translate-x-1/2 top-3" />
          <span className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-2">{t("contact_create_title")}</span>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => router.back()}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-[#334155] text-[#94A3B8] mt-2">
            <X className="w-4 h-4" />
          </motion.button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-4">
          {/* {t("contact_relation_type")} — 预设 chip + 自定义 */}
          <div>
            <label className={labelCls}>{t("contact_relation_type")}</label>
            <div className="flex gap-1.5 flex-wrap">
              {PRESET_RELATION_KEYS.map((r) => (
                <motion.button key={r} whileTap={{ scale: 0.93 }}
                  onClick={() => { setRelation(r); setShowCustomInput(false); }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                    !showCustomInput && relation === r
                      ? "bg-[#0066FF] text-white border-[#0066FF]"
                      : "bg-white dark:bg-[#0F172A] text-[#475569] dark:text-[#94A3B8] border-[#E2E8F0] dark:border-[#334155]"
                  }`}>
                  {t((RELATION_LABEL_KEYS[r] || "contacts_all") as never)}
                </motion.button>
              ))}
              {/* 自定义标签按钮 */}
              <motion.button whileTap={{ scale: 0.93 }}
                onClick={() => setShowCustomInput(true)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all flex items-center gap-1 ${
                  showCustomInput
                    ? "bg-[#0066FF] text-white border-[#0066FF]"
                    : "bg-white dark:bg-[#0F172A] text-[#475569] dark:text-[#94A3B8] border-dashed border-[#CBD5E1] dark:border-[#334155]"
                }`}>
                <Plus className="w-3 h-3" />{t("form_scene_custom")}
              </motion.button>
            </div>
            {/* 自定义输入框 */}
            <AnimatePresence>
              {showCustomInput && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }} className="overflow-hidden mt-2">
                  <input value={customRelation} onChange={(e) => setCustomRelation(e.target.value)}
                    placeholder="e.g. Mentor, Ex, Partner…"
                    className={inputCls} autoFocus />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 姓名 */}
          <div>
            <label className={labelCls}>{t("contact_name_label")} <span className="text-[#EF4444]">*</span></label>
            <input value={name} onChange={(e) => setName(e.target.value)}
              placeholder={t("contact_name_ph")} className={inputCls} autoFocus={!showCustomInput} />
          </div>

          {/* {t("contact_scene_label")} */}
          <div>
            <label className={labelCls}>{t("contact_scene_label")}</label>
            <input value={context} onChange={(e) => setContext(e.target.value)}
              placeholder="e.g. 2024 Beijing party" className={inputCls} />
          </div>

          {/* 可折叠扩展信息 */}
          <div>
            <button type="button" onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mb-2 hover:text-[#0066FF] transition-colors">
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {expanded ? t("collapse") : t("contact_expand")}
            </button>
            <AnimatePresence>
              {expanded && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }} className="space-y-3 overflow-hidden">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>{t("contact_phone_label")}</label>
                      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t("contact_optional")} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>{t("contact_city_label")}</label>
                      <input value={city} onChange={(e) => setCity(e.target.value)} placeholder={t("contact_optional")} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>{t("contact_company_label")}</label>
                    <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder={t("contact_optional")} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>{t("contact_tags_label")}</label>
                    <input value={tags} onChange={(e) => setTags(e.target.value)}
                      placeholder={t("contact_tags_ph")} className={inputCls} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.button whileTap={{ scale: 0.97 }} onClick={save}
            disabled={!name.trim() || saving}
            className="w-full h-12 bg-[#0066FF] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-40 shadow-md shadow-blue-500/20">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" />{t("saving")}</> : t("contact_submit")}
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
