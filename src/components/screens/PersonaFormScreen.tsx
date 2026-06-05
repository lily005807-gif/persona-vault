"use client";
import { useI18n } from "@/lib/i18n/useI18n";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, Loader2, ChevronDown, ChevronUp, Plus } from "lucide-react";
import { request } from "@/lib/api/request";
import { memory } from "@eazo/sdk";
import type { Persona } from "@/lib/db/schema/personas";

type PersonaType = "daily" | "larp" | "dating" | "work" | "custom";

const ALL_TYPE_OPTIONS: { key: PersonaType; labelKey: "form_scene_daily"|"form_scene_work"|"form_scene_dating"|"form_scene_larp"|"form_scene_custom"; color: string; modes: string[] }[] = [
  { key: "daily",  labelKey: "form_scene_daily",  color: "#0066FF", modes: ["daily"] },
  { key: "work",   labelKey: "form_scene_work",   color: "#059669", modes: ["daily"] },
  { key: "dating", labelKey: "form_scene_dating", color: "#D97706", modes: ["daily"] },
  { key: "larp",   labelKey: "form_scene_larp",   color: "#7C3AED", modes: ["larp"]  },
  { key: "custom", labelKey: "form_scene_custom", color: "#475569", modes: ["daily", "larp"] },
];

interface Props { personaId: string; mode?: "create" | "edit"; }

const inputCls = "w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] focus:outline-none focus:border-[#0066FF] text-base bg-white text-[#0F172A] placeholder:text-[#94A3B8] transition-colors";
const labelCls = "text-xs font-semibold text-[#475569] block mb-1.5";

export function PersonaFormScreen({ personaId, mode = "create" }: Props) {
  const router = useRouter();
  const { t, lang } = useI18n();
  const isEdit = mode === "edit";

  const [appMode] = useState<"daily" | "larp">(() => {
    try {
      const v = typeof window !== "undefined" ? localStorage.getItem("pv_app_mode") : null;
      return v === "larp" ? "larp" : "daily";
    } catch { return "daily"; }
  });

  const typeOptions = ALL_TYPE_OPTIONS.filter((o) => o.modes.includes(appMode));

  const [pageLoading, setPageLoading] = useState(isEdit);
  const [type, setType] = useState<PersonaType>(appMode === "larp" ? "larp" : "daily");
  const [customTypeName, setCustomTypeName] = useState("");
  const [alias, setAlias] = useState("");
  const [name, setName] = useState("");
  const [occupation, setOccupation] = useState("");
  const [city, setCity] = useState("");
  const [age, setAge] = useState("");
  const [badge, setBadge] = useState("");
  const [faction, setFaction] = useState("");
  const [personality, setPersonality] = useState("");
  const [backstory, setBackstory] = useState("");
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const loadExisting = useCallback(async () => {
    if (!isEdit) return;
    try {
      const res = await request(`/api/personas/${personaId}`);
      if (res.ok) {
        const p: Persona = await res.json();
        const t = p.type as PersonaType;
        setType(typeOptions.some((o) => o.key === t) ? t : "custom");
        setAlias(p.alias || "");
        setName(p.name || "");
        setOccupation(p.occupation || "");
        setCity(p.city || "");
        setAge(p.age || "");
        setBadge(p.badge || "");
        setFaction(p.faction || "");
        setPersonality(p.personality || "");
        setBackstory(p.backstory || "");
      }
    } finally { setPageLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, personaId]);

  useEffect(() => { loadExisting(); }, [loadExisting]);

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
    const displayName = alias.trim() || name.trim();
    if (!displayName) return;

    // 访客模式不支持保存
    const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
    if (isGuest) {
      const { toast } = await import("sonner");
      toast(lang === "zh" ? "访客模式无法保存，请登录后使用" : "Sign in to save your persona");
      return;
    }

    setSaving(true);
    try {
      const savedType = type === "custom" ? "other" : type;
      const payload = {
        name: name.trim() || alias.trim(),
        type: savedType,
        alias: alias.trim() || null,
        occupation: occupation.trim() || null,
        city: city.trim() || null,
        age: age.trim() || null,
        badge: type === "custom"
          ? (customTypeName.trim() || t("form_scene_custom"))
          : (badge.trim() || null),
        faction: faction.trim() || null,
        personality: personality.trim() || null,
        backstory: backstory.trim() || null,
      };
      const res = isEdit
        ? await request(`/api/personas/${personaId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await request("/api/personas", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
      if (res.ok) {
        const saved = await res.json();
        memory.reportAction({
          content: `User ${isEdit ? "updated" : "created"} persona: "${saved.alias || saved.name}"`,
          event_type: isEdit ? "update" : "create",
          page: "persona-form",
          metadata: { type: isEdit ? "update_persona" : "create_persona", persona_id: saved.id },
        }).catch(() => {});
        router.push(`/personas/${saved.id}`);
      } else {
        const { toast } = await import("sonner");
        toast(lang === "zh" ? "保存失败，请重试" : "Save failed, please try again");
      }
    } finally { setSaving(false); }
  };

  if (pageLoading) return (
    <div className="flex items-center justify-center min-h-svh">
      <Loader2 className="w-6 h-6 text-[#0066FF] animate-spin" />
    </div>
  );

  const fieldProps = {
    type, setType, customTypeName, setCustomTypeName, typeOptions,
    alias, setAlias, name, setName,
    occupation, setOccupation, city, setCity, age, setAge,
    badge, setBadge, faction, setFaction,
    personality, setPersonality, backstory, setBackstory,
    expanded, setExpanded, appMode,
  };

  if (isEdit) {
    return (
      <div className="flex flex-col min-h-svh bg-[#F4F8FC]">
        <div className="px-5 pt-6 pb-3 flex justify-between items-center bg-white sticky top-0 z-20 border-b border-[#E2E8F0]">
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push(`/personas/${personaId}`)}
            className="flex items-center gap-1.5 text-xs font-bold text-[#475569] hover:text-[#0066FF]">
            <ChevronLeft className="w-4 h-4" />{t("back")}
          </motion.button>
          <span className="text-sm font-bold text-[#0F172A]">{t("form_edit_title")}</span>
          <motion.button whileTap={{ scale: 0.97 }} onClick={save}
            disabled={(!alias.trim() && !name.trim()) || saving}
            className="text-xs font-bold text-[#0066FF] disabled:opacity-40">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : t("save")}
          </motion.button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pt-5 pb-8 space-y-4">
          <FormFields {...fieldProps} />
          <motion.button whileTap={{ scale: 0.97 }} onClick={save}
            disabled={(!alias.trim() && !name.trim()) || saving}
            className="w-full h-13 bg-gradient-to-r from-[#3B82F6] to-[#0066FF] text-white text-[15px] font-bold rounded-2xl flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg shadow-blue-500/30">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" />{t("saving")}</> : t("form_save_edit")}
          </motion.button>
        </div>
      </div>
    );
  }

  // 新建模式：3/5 屏 bottom sheet
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center pb-[env(safe-area-inset-bottom)]"
      style={{ backgroundColor: "rgba(0,0,0,0.25)", backdropFilter: "blur(2px)" }}>
      <motion.div
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring" as const, stiffness: 380, damping: 38 }}
        drag="y" dragConstraints={{ top: 0 }} dragElastic={0.15}
        onDragEnd={(_, info) => { if (info.offset.y > 120 || info.velocity.y > 500) router.push("/"); }}
        style={{ height: "62svh" }}
        className="w-full max-w-lg bg-white rounded-t-3xl flex flex-col"
      >
        <div className="flex-shrink-0 pt-3 pb-2 px-5 flex items-center justify-between relative">
          <div className="w-10 h-1 bg-[#E2E8F0] rounded-full absolute left-1/2 -translate-x-1/2 top-3" />
          <span className="text-sm font-bold text-[#0F172A] mt-2">
            {appMode === "larp" ? t("form_create_title_larp") : t("form_create_title_daily")}
          </span>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => router.push("/")}
            className="p-1.5 rounded-full hover:bg-slate-100 text-[#94A3B8] mt-2">
            <X className="w-4 h-4" />
          </motion.button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-4">
          <FormFields {...fieldProps} />
          <motion.button whileTap={{ scale: 0.97 }} onClick={save}
            disabled={(!alias.trim() && !name.trim()) || saving}
            className="w-full h-13 bg-gradient-to-r from-[#3B82F6] to-[#0066FF] text-white text-[15px] font-bold rounded-2xl flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg shadow-blue-500/30">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" />{t("saving")}</> : t("form_save_create")}
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

interface FieldsProps {
  type: PersonaType; setType: (v: PersonaType) => void;
  customTypeName: string; setCustomTypeName: (v: string) => void;
  typeOptions: typeof ALL_TYPE_OPTIONS;
  alias: string; setAlias: (v: string) => void;
  name: string; setName: (v: string) => void;
  occupation: string; setOccupation: (v: string) => void;
  city: string; setCity: (v: string) => void;
  age: string; setAge: (v: string) => void;
  badge: string; setBadge: (v: string) => void;
  faction: string; setFaction: (v: string) => void;
  personality: string; setPersonality: (v: string) => void;
  backstory: string; setBackstory: (v: string) => void;
  expanded: boolean; setExpanded: (v: boolean) => void;
  appMode: "daily" | "larp";
}

function FormFields({
  type, setType, customTypeName, setCustomTypeName, typeOptions,
  alias, setAlias, name, setName,
  occupation, setOccupation, city, setCity, age, setAge,
  badge, setBadge, faction, setFaction,
  personality, setPersonality, backstory, setBackstory,
  expanded, setExpanded, appMode,
}: FieldsProps) {
  const { t, lang } = useI18n();
  return (
    <>
      <div>
        <label className={labelCls}>{t("sceneType")}</label>
        <div className="flex gap-1.5 flex-wrap">
          {typeOptions.map((opt) => (
            <motion.button key={opt.key} whileTap={{ scale: 0.93 }}
              onClick={() => setType(opt.key)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-all flex items-center gap-1"
              style={type === opt.key
                ? { color: "#fff", backgroundColor: opt.color, borderColor: opt.color }
                : { color: opt.color, backgroundColor: opt.color + "12", borderColor: opt.color + "30" }
              }>
              {opt.key === "custom" && <Plus className="w-3 h-3" />}
              {t(opt.labelKey)}
            </motion.button>
          ))}
        </div>
        <AnimatePresence>
          {type === "custom" && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }} className="overflow-hidden mt-2">
              <input value={customTypeName} onChange={(e) => setCustomTypeName(e.target.value)}
                placeholder={t("form_custom_ph")}
                className={inputCls} autoFocus />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 分身昵称 */}
      <div>
        <label className={labelCls}>
          {appMode === "larp" ? t("form_alias_label_larp") : t("form_alias_label_daily")}
          <span className="text-[#EF4444] ml-0.5">*</span>
        </label>
        <input value={alias} onChange={(e) => setAlias(e.target.value)}
          placeholder={appMode === "larp" ? t("form_alias_ph_larp") : t("form_alias_ph_daily")}
          className={inputCls} autoFocus={type !== "custom"} />
      </div>

      {/* 折叠详细字段 */}
      <div>
        <button type="button" onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#475569] mb-2 hover:text-[#0066FF] transition-colors">
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {expanded ? t("collapseInfo") : t("addMoreInfo")}
        </button>
        <AnimatePresence>
          {expanded && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
              className="overflow-hidden space-y-3 pt-1">
              <div>
                <label className={labelCls}>{t("form_real_name")}</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("contact_optional")} className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>{appMode === "larp" ? t("form_occ_larp") : t("form_occ_daily")}</label>
                  <input value={occupation} onChange={(e) => setOccupation(e.target.value)} placeholder="e.g. Finance Manager" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>{appMode === "larp" ? t("form_city_larp") : t("form_city_daily")}</label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Suzhou" className={inputCls} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>{t("form_age")}</label>
                  <input value={age} onChange={(e) => setAge(e.target.value)} placeholder="e.g. 28" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>{type === "custom" ? t("form_badge_custom") : t("form_badge")}</label>
                  <input value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="e.g. Classified" className={inputCls} />
                </div>
              </div>
              {(appMode === "larp" || type === "larp") && (
                <div className="grid grid-cols-2 gap-3 pt-1 border-t border-dashed border-purple-200">
                  <div>
                    <label className={labelCls}>{t("form_faction")}</label>
                    <input value={faction} onChange={(e) => setFaction(e.target.value)} placeholder="e.g. Royal Guard"
                      className="w-full h-11 px-3 rounded-xl border border-purple-200 focus:outline-none focus:border-purple-500 text-base bg-white text-[#0F172A] placeholder:text-[#94A3B8]" />
                  </div>
                  <div>
                    <label className={labelCls}>{t("form_personality")}</label>
                    <input value={personality} onChange={(e) => setPersonality(e.target.value)} placeholder="e.g. Suspicious, quiet"
                      className="w-full h-11 px-3 rounded-xl border border-purple-200 focus:outline-none focus:border-purple-500 text-base bg-white text-[#0F172A] placeholder:text-[#94A3B8]" />
                  </div>
                </div>
              )}
              <div>
                <label className={labelCls}>{t("backstory")}</label>
                <textarea value={backstory} onChange={(e) => setBackstory(e.target.value)}
                  placeholder={t("form_backstory_ph")} rows={5} style={{ minHeight: "120px" }}
                  className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:outline-none focus:border-[#0066FF] text-base bg-white text-[#0F172A] placeholder:text-[#94A3B8] resize-none" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
