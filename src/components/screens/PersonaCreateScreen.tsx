"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { X, Plus } from "lucide-react";
import { request } from "@/lib/api/request";
import { memory } from "@eazo/sdk";
import { useI18n } from "@/lib/i18n/useI18n";

type PersonaType = "daily" | "larp" | "dating" | "work" | "other";

export function PersonaCreateScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const [type, setType] = useState<PersonaType>("daily");
  const [name, setName] = useState("");
  const [alias, setAlias] = useState("");
  const [occupation, setOccupation] = useState("");
  const [city, setCity] = useState("");
  const [age, setAge] = useState("");
  const [badge, setBadge] = useState("");
  // LARP fields
  const [faction, setFaction] = useState("");
  const [personality, setPersonality] = useState("");
  const [backstory, setBackstory] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim() && !alias.trim()) return;
    setSaving(true);
    try {
      const res = await request("/api/personas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || alias.trim(),
          type,
          alias: alias.trim() || null,
          occupation: occupation.trim() || null,
          city: city.trim() || null,
          age: age.trim() || null,
          badge: badge.trim() || null,
          faction: faction.trim() || null,
          personality: personality.trim() || null,
          backstory: backstory.trim() || null,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        memory
          .reportAction({
            content: `User created persona: "${created.alias || created.name}"`,
            event_type: "create",
            page: "persona-create",
            metadata: { type: "create_persona", persona_id: created.id, persona_type: created.type },
          })
          .catch(() => {});
        router.push(`/personas/${created.id}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const typeOptions: { key: PersonaType; label: string }[] = [
    { key: "daily", label: t("form_scene_daily") },
    { key: "larp", label: t("form_scene_larp") },
    { key: "dating", label: t("form_scene_dating") },
    { key: "work", label: t("form_scene_work") },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-white/10 dark:bg-black/20 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring" as const, stiffness: 400, damping: 40 }}
        drag="y"
        dragConstraints={{ top: 0 }}
        dragElastic={0.2}
        onDragEnd={(_, info) => {
          if (info.offset.y > 100 || info.velocity.y > 500) router.push("/");
        }}
        className="w-full max-w-lg bg-white dark:bg-[#1E293B] rounded-t-2xl md:rounded-2xl flex flex-col max-h-[92svh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex justify-between items-center border-b border-[#E2E8F0] dark:border-[#334155] bg-slate-50 dark:bg-[#0F172A]">
          <div className="w-8 h-1 bg-[#E2E8F0] rounded-full md:hidden" />
          <div className="flex items-center gap-1.5">
            <Plus className="w-5 h-5 text-[#0066FF]" />
            <span className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{t("form_create_title_daily")}</span>
          </div>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => router.push("/")}
            aria-label="close"
            className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-[#334155] transition-all text-[#94A3B8]"
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>

        <div className="flex-1 px-5 pt-4 space-y-4 overflow-y-auto pb-6">
          {/* Type Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#475569] dark:text-[#94A3B8] uppercase">{t("contact_relation_type")}</label>
            <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-[#0F172A] p-1 rounded-xl border border-slate-200 dark:border-[#334155]">
              {typeOptions.map((opt) => (
                <motion.button
                  key={opt.key}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setType(opt.key)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                    type === opt.key
                      ? "bg-white dark:bg-[#1E293B] text-[#0066FF] shadow-sm"
                      : "text-[#475569] dark:text-[#94A3B8]"
                  }`}
                >
                  {opt.label}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Basic Fields */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                {type === "larp" ? t("form_alias_label_larp") : t("detail_field_real")} <span className="text-[#EF4444]">*</span>
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Real name (for your reference only)"
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#334155] focus:outline-none focus:border-[#0066FF] text-base bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                {type === "larp" ? t("form_alias_label_larp") : t("form_alias_label_daily")}
              </label>
              <input
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder={type === "larp" ? t("form_alias_ph_larp") : t("form_alias_ph_daily")}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#334155] focus:outline-none focus:border-[#0066FF] text-base bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                  {type === "larp" ? t("form_occ_larp") : t("form_occ_daily")}
                </label>
                <input
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="e.g. Finance Manager"
                  className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#334155] focus:outline-none focus:border-[#0066FF] text-base bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                  {type === "larp" ? t("form_city_larp") : t("form_city_daily")}
                </label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Suzhou, Beijing"
                  className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#334155] focus:outline-none focus:border-[#0066FF] text-base bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">{t("form_age")}</label>
                <input
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 28"
                  className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#334155] focus:outline-none focus:border-[#0066FF] text-base bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">{t("form_badge")}</label>
                <input
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="e.g. Classified, Restricted"
                  className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#334155] focus:outline-none focus:border-[#0066FF] text-base bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8]"
                />
              </div>
            </div>
          </div>

          {/* LARP Extended Fields */}
          {type === "larp" && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3 pt-3 border-t border-dashed border-purple-200 dark:border-purple-800"
            >
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold text-purple-700 dark:text-purple-400 uppercase flex items-center gap-1">
                  🃏 LARP Character Module
                </h4>
                <span className="text-[9px] text-purple-500 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 px-1.5 rounded font-mono">
                  LARP MODE
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-purple-50/40 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800">
                  <label className="text-[10px] font-bold text-purple-800 dark:text-purple-400 block mb-1">{t("form_faction")}</label>
                  <input
                    value={faction}
                    onChange={(e) => setFaction(e.target.value)}
                    placeholder="e.g. Royal Guard / Lone Wolf"
                    className="w-full h-8 px-2 bg-white dark:bg-[#1E293B] rounded border border-purple-200 dark:border-purple-800 text-xs text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none"
                  />
                </div>
                <div className="p-3 rounded-xl bg-purple-50/40 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800">
                  <label className="text-[10px] font-bold text-purple-800 dark:text-purple-400 block mb-1">{t("form_personality")}</label>
                  <input
                    value={personality}
                    onChange={(e) => setPersonality(e.target.value)}
                    placeholder="e.g. Suspicious, quiet"
                    className="w-full h-8 px-2 bg-white dark:bg-[#1E293B] rounded border border-purple-200 dark:border-purple-800 text-xs text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-purple-50/40 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800 space-y-1.5">
                <label className="text-[10px] font-bold text-purple-800 dark:text-purple-400 block">{t("form_backstory")}索</label>
                <textarea
                  value={backstory}
                  onChange={(e) => setBackstory(e.target.value)}
                  placeholder="Character background, relationships, storyline…"
                  rows={3}
                  className="w-full p-2 bg-white dark:bg-[#1E293B] rounded border border-purple-200 dark:border-purple-800 text-xs text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none resize-none"
                />
              </div>
            </motion.div>
          )}

          {/* Backstory for non-LARP */}
          {type !== "larp" && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">{t("form_backstory")}</label>
              <textarea
                value={backstory}
                onChange={(e) => setBackstory(e.target.value)}
                placeholder={t("form_backstory_ph")}
                rows={3}
                className="w-full p-3 rounded-lg border border-[#E2E8F0] dark:border-[#334155] focus:outline-none focus:border-[#0066FF] text-sm bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] resize-none"
              />
            </div>
          )}

          {/* Save */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={save}
            disabled={(!name.trim() && !alias.trim()) || saving}
            className="w-full h-12 bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold rounded-xl transition-all flex items-center justify-center shadow-md disabled:opacity-40"
          >
            {saving ? t("saving") : t("form_save_create")}
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
