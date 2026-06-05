"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Search, X, Lock } from "lucide-react";
import { request } from "@/lib/api/request";
import { useEazo } from "@eazo/sdk/react";
import { LoginScreen } from "@/components/screens/LoginScreen";
import type { Persona } from "@/lib/db/schema/personas";
import { useI18n } from "@/lib/i18n/useI18n";

const TYPE_META_BASE: Record<string, { color: string; tagBg: string; tagBorder: string; glow: string }> = {
  daily:  { color: "#0066FF", tagBg: "bg-blue-50",   tagBorder: "border-blue-100",   glow: "from-blue-500/10"   },
  dating: { color: "#D97706", tagBg: "bg-amber-50",  tagBorder: "border-amber-100",  glow: "from-amber-500/10"  },
  larp:   { color: "#7C3AED", tagBg: "bg-purple-50", tagBorder: "border-purple-100", glow: "from-purple-500/10" },
  work:   { color: "#059669", tagBg: "bg-emerald-50",tagBorder: "border-emerald-100",glow: "from-emerald-500/10"},
  other:  { color: "#475569", tagBg: "bg-slate-50",  tagBorder: "border-slate-100",  glow: "from-slate-500/10"  },
};

// SEG_TABS built dynamically inside component using t()
// labels resolved via t() inside component
const SEG_TABS_STATIC = [
  { key: "all" }, { key: "daily" }, { key: "dating" },
  { key: "larp" }, { key: "work" }, { key: "other" },
] as const;

/* ── 分身卡片（对齐设计稿）── */
function PersonaCard({ persona, contactCount = 0, onClick, typeMeta }: {
  persona: Persona; contactCount?: number; onClick: () => void;
  typeMeta: Record<string, { label: string; color: string; tagBg: string; tagBorder: string; glow: string }>;
}) {
  const { t } = useI18n();
  const m = typeMeta[persona.type] ?? typeMeta.other;
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="relative rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B] p-5 shadow-sm hover:shadow-md transition-shadow cursor-pointer select-none overflow-hidden"
    >
      {/* 右上角渐变光晕 */}
      <div className={`absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl ${m.glow} to-transparent pointer-events-none`} />

      {/* 场景标签 + 活跃关系 */}
      <div className="flex justify-between items-start mb-3">
        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${m.tagBg} ${m.tagBorder}`}
          style={{ color: m.color }}>
          {m.label}
        </span>
        <div className="flex items-center gap-1">
          <span className={`w-1.5 h-1.5 rounded-full ${contactCount > 0 ? "bg-emerald-500" : "bg-slate-300"}`} />
          <span className="text-[10px] text-[#94A3B8] font-mono">
            {contactCount > 0 ? `${contactCount} ${t("hub_contacts_count")}` : t("noContactTip")}
          </span>
        </div>
      </div>

      {/* 昵称 */}
      <h3 className="text-[17px] font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug mb-1.5">
        {persona.alias || persona.name}
      </h3>

      {/* 人设描述 */}
      {persona.backstory && (
        <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] leading-relaxed line-clamp-2 mb-3">
          {persona.backstory}
        </p>
      )}

      {/* 属性行 */}
      {(persona.occupation || persona.city || persona.age) && (
        <div className="flex items-center gap-3 flex-wrap mb-4">
          {persona.occupation && <span className="text-[11px] text-[#64748B]">💼 {persona.occupation}</span>}
          {persona.city && <span className="text-[11px] text-[#64748B]">📍 {persona.city}</span>}
          {persona.age && <span className="text-[11px] text-[#64748B]">{persona.age}</span>}
        </div>
      )}

      {/* 底部：时间 + 进入 */}
      <div className="pt-3 border-t border-slate-100 dark:border-[#334155] flex justify-between items-center">
        <span className="text-[10px] text-[#94A3B8] font-mono">
          {t("hub_updated")} {new Date(persona.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
        </span>
        <span className="flex items-center gap-1 text-[12px] font-bold" style={{ color: m.color }}>
          {t("hub_enter_card")}
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd"/>
          </svg>
        </span>
      </div>
    </motion.div>
  );
}

function PersonaCardSkeleton() {
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white dark:bg-[#1E293B] p-5 animate-pulse">
      <div className="flex justify-between mb-3">
        <div className="h-4 w-16 bg-gray-100 dark:bg-gray-700 rounded" />
        <div className="h-4 w-20 bg-gray-100 dark:bg-gray-700 rounded" />
      </div>
      <div className="h-5 w-36 bg-gray-100 dark:bg-gray-700 rounded mb-2" />
      <div className="h-3 w-full bg-gray-100 dark:bg-gray-700 rounded mb-1" />
      <div className="h-3 w-2/3 bg-gray-100 dark:bg-gray-700 rounded mb-4" />
      <div className="h-3 w-32 bg-gray-100 dark:bg-gray-700 rounded" />
    </div>
  );
}

/* ── 主屏幕 ── */
export function PersonaHubScreen() {
  const router = useRouter();
  const user = useEazo((s) => s.auth.user);
  const { t } = useI18n();
  const TYPE_META: Record<string, { label: string; color: string; tagBg: string; tagBorder: string; glow: string }> = {
    ...Object.fromEntries(Object.entries(TYPE_META_BASE).map(([k, v]) => [k, {
      ...v,
      label: k === "daily" ? t("sceneDailyPrivacy") : k === "dating" ? t("sceneDating") : k === "larp" ? t("sceneLarp") : k === "work" ? t("sceneWork") : t("sceneOther"),
    }])),
  };
  const SEG_TABS = SEG_TABS_STATIC.map((s) => ({
    key: s.key,
    label: s.key === "all" ? t("all") : s.key === "daily" ? t("modeDaily") : s.key === "dating" ? t("sceneDating") : s.key === "larp" ? t("sceneLarp") : s.key === "work" ? t("sceneWork") : t("sceneOther"),
  }));
  const authLoading = useEazo((s) => s.auth.loading);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [contactCounts, setContactCounts] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [guestMode, setGuestMode] = useState(false);
  const [search, setSearch] = useState("");
  const [filterKey, setFilterKey] = useState("all");
  const [showFilter, setShowFilter] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "card">("list");
  const [cardIndex, setCardIndex] = useState(0);
  const [appMode, setAppMode] = useState("all");

  // 读取 appMode
  useEffect(() => {
    try { setAppMode(localStorage.getItem("pv_app_mode") ?? "all"); } catch {/**/}
    const handler = () => {
      try { setAppMode(localStorage.getItem("pv_app_mode") ?? "all"); } catch {/**/}
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  // {t("modeDaily")}筛选项（无剧本杀）；{t("modeLarp")}不显示筛选
  const visibleSegTabs = appMode === "larp"
    ? SEG_TABS
    : SEG_TABS.filter(t => t.key !== "larp");
  const [fabVisible, setFabVisible] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastY = useRef(0);

  useEffect(() => {
    try { if (localStorage.getItem("pv_guest_id")) setGuestMode(true); } catch { /**/ }
  }, []);

  const isLoggedIn = !!user || guestMode;

  const loadPersonas = useCallback(async () => {
    if (!isLoggedIn) return;
    try {
      const endpoint = guestMode ? "/api/demo/personas" : "/api/personas";
      const res = guestMode ? await fetch(endpoint) : await request(endpoint);
      if (res.ok) {
        const data: Persona[] = await res.json();
        setPersonas(data);
        // 顺便拉关系人数量（用于卡片活跃关系显示）
        const countsEndpoint = guestMode ? "/api/demo/contacts" : "/api/contacts";
        const cRes = guestMode ? await fetch(countsEndpoint) : await request(countsEndpoint);
        if (cRes.ok) {
          const contacts = await cRes.json();
          const counts: Record<number, number> = {};
          // 简单统计：后续可换成精确的 per-persona 计数
          data.forEach((p) => { counts[p.id] = 0; });
          contacts.forEach((c: any) => {
            if (c.personaId && counts[c.personaId] !== undefined) counts[c.personaId]++;
          });
          setContactCounts(counts);
        }
      }
    } finally { setLoading(false); }
  }, [isLoggedIn, guestMode]);

  useEffect(() => { loadPersonas(); }, [loadPersonas]);

  const filtered = personas.filter((p) => {
    const matchType = filterKey === "all" || p.type === filterKey;
    const q = search.toLowerCase();
    const matchSearch = !q
      || (p.alias || "").toLowerCase().includes(q)
      || (p.name || "").toLowerCase().includes(q)
      || (p.occupation || "").toLowerCase().includes(q)
      || (p.city || "").toLowerCase().includes(q);
    return matchType && matchSearch;
  });

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const y = el.scrollTop;
    setFabVisible(y <= lastY.current || y < 80);
    lastY.current = y;
  };

  if (!authLoading && !isLoggedIn) {
    return <LoginScreen onGuestLogin={() => { setGuestMode(true); loadPersonas(); }} />;
  }

  return (
    <div className="flex flex-col min-h-svh bg-[#F4F8FC] dark:bg-[#0F172A]">

      {/* Header */}
      <div className="px-5 pt-6 pb-2 flex justify-between items-center bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-md sticky top-0 z-20 border-b border-[#E2E8F0] dark:border-[#1E293B]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0066FF] animate-pulse" />
          <span className="text-[15px] font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">{t("hub_title")}</span>
        </div>
        <div className="flex items-center gap-2">
          <motion.button whileTap={{ scale: 0.95 }}
            onClick={() => router.push("/ai-generator")}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-100 text-[11px] font-semibold text-[#0066FF]">
            <Sparkles className="w-3 h-3 animate-pulse" />{t("hub_ai_btn")}
          </motion.button>
        </div>
      </div>

      {/* 状态卡片 */}
      <div className="px-5 pt-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">{t("dataShield")}</span>
            <span className="px-2 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase bg-emerald-50 text-emerald-600 border border-emerald-100">{t("hub_running")}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: t("activePersonas"), value: loading ? "…" : `${personas.length}` },
              { label: t("linkedContacts"), value: loading ? "…" : `${Object.values(contactCounts).reduce((a,b) => a+b, 0)}` },
              { label: t("conflictThreat"), value: t("hub_conflict_low"), small: true },
            ].map((s) => (
              <div key={s.label} className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0F172A] border border-slate-100 dark:border-[#334155] text-center">
                <p className="text-xs text-[#94A3B8] mb-0.5">{s.label}</p>
                <p className="text-sm font-bold text-[#0066FF]">{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 搜索 + 筛选 */}
      <div className="px-5 pt-3 pb-0">
        <div className="flex gap-2 mb-2.5">
          <div className="flex-1 flex items-center gap-2 h-9 px-3 rounded-lg bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155]">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] flex-shrink-0" />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder={t("hub_search_ph")}
              className="flex-1 text-[13px] bg-transparent text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none" />
            {search && <button onClick={() => setSearch("")}><X className="w-3 h-3 text-[#94A3B8]" /></button>}
          </div>
          {/* 筛选胶囊 — {t("modeLarp")}下隐藏 */}
          {appMode !== "larp" && (
          <div className="relative flex-shrink-0">
            <motion.button whileTap={{ scale: 0.93 }}
              onClick={() => setShowFilter(v => !v)}
              className="flex items-center gap-1.5 h-9 px-3 rounded-lg text-[12px] font-semibold border transition-all"
              style={filterKey !== "all"
                ? { backgroundColor: TYPE_META[filterKey]?.color ?? "#0066FF", color: "#fff", borderColor: "transparent" }
                : { backgroundColor: "#fff", color: "#475569", borderColor: "#E2E8F0" }
              }>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/>
              </svg>
              {filterKey !== "all" ? TYPE_META[filterKey]?.label : t("filter")}
            </motion.button>
            <AnimatePresence>
              {showFilter && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowFilter(false)} />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ type: "spring" as const, stiffness: 500, damping: 40 }}
                    className="absolute right-0 top-11 z-50 w-36 bg-white dark:bg-[#1E293B] rounded-xl shadow-xl border border-[#E2E8F0] dark:border-[#334155] overflow-hidden py-1">
                    {visibleSegTabs.map((f) => {
                      const active = filterKey === f.key;
                      return (
                        <motion.button key={f.key} whileTap={{ scale: 0.97 }}
                          onClick={() => { setFilterKey(f.key); setShowFilter(false); }}
                          className="w-full flex items-center justify-between px-3.5 py-2.5 text-[13px] transition-colors"
                          style={active ? { color: TYPE_META[f.key]?.color ?? "#0066FF" } : { color: "#475569" }}>
                          <span className="font-medium">{f.label}</span>
                          {active && (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12"/>
                            </svg>
                          )}
                        </motion.button>
                      );
                    })}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
          )} {/* {t("modeLarp")}条件渲染结束 */}
        </div>

        {/* 分身档案 标题行 + 模式切换 */}
        <div className="flex justify-between items-center px-0.5 mb-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
            {t("myArchive")} ({loading ? "…" : filtered.length})
          </h2>
          {/* 列表 / 卡片轮播 切换 — 移至此处 */}
          <div className="flex bg-[#F1F5F9] dark:bg-[#1E293B] rounded-lg p-0.5">
            {([["list", "☰"], ["card", "⊡"]] as const).map(([m, icon]) => (
              <motion.button key={m} whileTap={{ scale: 0.9 }}
                onClick={() => { setViewMode(m); setCardIndex(0); }}
                className={`w-7 h-7 rounded-md flex items-center justify-center text-[13px] transition-colors ${viewMode === m ? "bg-white dark:bg-[#334155] shadow-sm text-[#0066FF]" : "text-[#94A3B8]"}`}>
                {icon}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* 卡片列表 / 轮播 */}
      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-5 pb-24">
        {loading ? (
          <div className="space-y-4 pt-1">{[1,2].map(n => <PersonaCardSkeleton key={n} />)}</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/20 flex items-center justify-center">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0066FF" strokeWidth="1.8">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
            </div>
            <p className="text-sm text-[#94A3B8]">
              {search || filterKey !== "all" ? t("noPersonaTip") : t("hub_no_personas")}
            </p>
          </div>
        ) : viewMode === "card" ? (
          /* ── 卡片层叠模式：充满一屏，后面的卡片可见形成层叠感 ── */
          <div className="relative" style={{ height: "calc(100svh - 340px)", minHeight: 360 }}>
            {/* 后景卡片：营造层叠视觉 */}
            {filtered.length > 2 && (
              <div className="absolute inset-x-4 top-6 bottom-0 rounded-2xl border border-[#E2E8F0] bg-white/50 shadow-sm"
                style={{ transform: "scale(0.93) translateY(0px)", zIndex: 1 }} />
            )}
            {filtered.length > 1 && (
              <div className="absolute inset-x-2 top-3 bottom-0 rounded-2xl border border-[#E2E8F0] bg-white/70 shadow-sm"
                style={{ transform: "scale(0.96) translateY(0px)", zIndex: 2 }} />
            )}

            {/* 当前卡片 */}
            <AnimatePresence mode="wait">
              <motion.div key={cardIndex}
                className="absolute inset-0"
                style={{ zIndex: 10 }}
                initial={{ opacity: 0, x: 60, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -60, scale: 0.96 }}
                transition={{ type: "spring" as const, stiffness: 380, damping: 38 }}
                drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.15}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60 && cardIndex < filtered.length - 1) setCardIndex(i => i + 1);
                  if (info.offset.x > 60 && cardIndex > 0) setCardIndex(i => i - 1);
                }}
              >
                {/* 卡片内容充满容器 */}
                <div className="h-full rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-lg overflow-hidden flex flex-col">
                  {(() => {
                    const p = filtered[cardIndex];
                    const m = TYPE_META[p.type] ?? TYPE_META.other;
                    return (
                      <>
                        {/* 顶部色条 */}
                        <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${m.color}, ${m.color}60)` }} />
                        <div className="flex-1 p-5 flex flex-col cursor-pointer"
                          onClick={() => router.push(`/personas/${p.id}`)}>
                          {/* 场景标签 + 活跃关系 */}
                          <div className="flex justify-between items-start mb-4">
                            <span className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${m.tagBg} ${m.tagBorder}`}
                              style={{ color: m.color }}>{m.label}</span>
                            <div className="flex items-center gap-1">
                              <span className={`w-2 h-2 rounded-full ${(contactCounts[p.id] ?? 0) > 0 ? "bg-emerald-500" : "bg-slate-300"}`} />
                              <span className="text-[11px] text-[#94A3B8]">
                                {(contactCounts[p.id] ?? 0) > 0 ? `${contactCounts[p.id]} contacts` : t("hub_no_relation")}
                              </span>
                            </div>
                          </div>
                          {/* 昵称大字 */}
                          <h2 className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-2">{p.alias || p.name}</h2>
                          {/* 人设描述 */}
                          {p.backstory && (
                            <p className="text-[13px] text-[#475569] dark:text-[#94A3B8] leading-relaxed mb-4 line-clamp-3">{p.backstory}</p>
                          )}
                          {/* 属性 */}
                          <div className="flex flex-wrap gap-3 mb-4">
                            {p.occupation && <span className="text-[12px] text-[#64748B]">💼 {p.occupation}</span>}
                            {p.city && <span className="text-[12px] text-[#64748B]">📍 {p.city}</span>}
                            {p.age && <span className="text-[12px] text-[#64748B]">{p.age}</span>}
                          </div>
                          <div className="flex-1" />
                          {/* 底部 */}
                          <div className="pt-3 border-t border-slate-100 dark:border-[#334155] flex justify-between items-center">
                            <span className="text-[11px] text-[#94A3B8]">
                              {t("hub_updated")} {new Date(p.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                            </span>
                            <span className="text-[12px] font-bold" style={{ color: m.color }}>{t("hub_enter_card")}</span>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* 分页指示 — 浮在底部 */}
            {filtered.length > 1 && (
              <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-2" style={{ zIndex: 20 }}>
                {filtered.map((_, i) => (
                  <motion.button key={i} onClick={() => setCardIndex(i)}
                    animate={{ width: i === cardIndex ? 20 : 6, backgroundColor: i === cardIndex ? "#0066FF" : "#CBD5E1" }}
                    transition={{ type: "spring" as const, stiffness: 500, damping: 40 }}
                    className="h-1.5 rounded-full"
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* ── 列表模式 ── */
          <div className="space-y-4 pt-1">
            <AnimatePresence initial={false}>
              {filtered.map((p, i) => (
                <motion.div key={p.id}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  transition={{ type: "spring" as const, stiffness: 400, damping: 40, delay: i * 0.04 }}>
                  <PersonaCard
                    persona={p}
                    contactCount={contactCounts[p.id] ?? 0}
                    typeMeta={TYPE_META}
                    onClick={() => router.push(`/personas/${p.id}`)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* 底部隐私提示 */}
        {!loading && filtered.length > 0 && (
          <div className="mx-0 p-3 rounded-xl bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] flex items-center justify-center gap-1.5">
            <Lock className="w-3 h-3 text-[#94A3B8]" />
            <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{t("privacyBanner")}</span>
          </div>
        )}
      </div>

      {/* FAB */}
      <AnimatePresence>
        {fabVisible && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 16 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring" as const, stiffness: 420, damping: 36 }}
            onClick={() => router.push("/personas/new")}
            className="fixed bottom-20 right-4 z-30 w-12 h-12 rounded-full bg-[#0066FF] text-white shadow-lg shadow-blue-500/30 flex items-center justify-center md:bottom-6"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
