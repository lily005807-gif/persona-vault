"use client";
import { useI18n } from "@/lib/i18n/useI18n";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Plus, ChevronRight, User } from "lucide-react";
import { request } from "@/lib/api/request";
import { useEazo } from "@eazo/sdk/react";
import { RelationGraph } from "@/components/screens/RelationGraph";
import type { Contact } from "@/lib/db/schema/contacts";

const RELATION_COLORS: Record<string, string> = {
  // English keys (default)
  "friend": "#0066FF", "colleague": "#059669", "dating": "#D97706",
  "family": "#7C3AED", "stranger": "#94A3B8", "other": "#475569",
  // Legacy Chinese relation values (kept for backward-compat with old data)
  "\u670b\u53cb": "#0066FF", "\u540c\u4e8b": "#059669", "\u76f8\u4eb2\u5bf9\u8c61": "#D97706",
  "\u5bb6\u4eba": "#7C3AED", "\u964c\u751f\u4eba": "#94A3B8", "\u5176\u4ed6": "#475569",
};

// Map legacy Chinese values → English key for i18n
export const ZH_TO_KEY: Record<string, string> = {
  "\u670b\u53cb": "friend", "\u540c\u4e8b": "colleague", "\u76f8\u4eb2\u5bf9\u8c61": "dating",
  "\u5bb6\u4eba": "family", "\u964c\u751f\u4eba": "stranger", "\u5176\u4ed6": "other",
};

// Tab keys for i18n — resolved at render time
const REL_TAB_ENTRIES: { key: string; i18nKey: string }[] = [
  { key: "all",       i18nKey: "contacts_all" },
  { key: "friend",    i18nKey: "contacts_friends" },
  { key: "colleague", i18nKey: "contacts_colleagues" },
  { key: "dating",    i18nKey: "contacts_date" },
  { key: "family",    i18nKey: "contacts_family" },
  { key: "stranger",  i18nKey: "contacts_strangers" },
];

// Translate a relation value (English key or Chinese legacy) to display label
const REL_KEY_TO_I18N: Record<string, string> = {
  "friend": "contacts_friends", "colleague": "contacts_colleagues",
  "dating": "contacts_date", "family": "contacts_family",
  "stranger": "contacts_strangers", "other": "contacts_other",
};
export function useRelationLabel() {
  const { t } = useI18n();
  return (rel: string | null | undefined): string => {
    if (!rel) return "";
    const key = ZH_TO_KEY[rel] ?? rel;
    const i18nKey = REL_KEY_TO_I18N[key];
    return i18nKey ? t(i18nKey as never) : rel;
  };
}

function ContactRow({ contact, onClick }: { contact: Contact; onClick: () => void }) {
  const relKey = ZH_TO_KEY[contact.relation ?? ""] ?? contact.relation ?? "";
  const color = RELATION_COLORS[relKey] ?? RELATION_COLORS[contact.relation ?? ""] ?? "#94A3B8";
  const initial = (contact.name || "?")[0].toUpperCase();
  const tags = contact.tags?.split(",").filter(Boolean) ?? [];
  const relLabel = useRelationLabel();

  return (
    <motion.div
      whileTap={{ scale: 0.985 }}
      onClick={onClick}
      className="flex items-center gap-3 px-4 py-3.5 bg-white dark:bg-[#1E293B] border-b border-[#F1F5F9] dark:border-[#334155] cursor-pointer"
    >
      <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold text-white"
        style={{ backgroundColor: color }}>
        {initial}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">{contact.name}</span>
          {contact.relation && (
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded flex-shrink-0"
              style={{ color, backgroundColor: color + "14", borderRadius: "4px" }}>
              {relLabel(contact.relation)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {contact.context && (
            <span className="text-[11px] text-[#94A3B8] truncate max-w-[160px]">{contact.context}</span>
          )}
          {tags.slice(0, 2).map(t => (
            <span key={t} className="text-[10px] text-[#0066FF] bg-blue-50 dark:bg-blue-950/30 px-1.5 py-0.5 rounded">
              {t.trim()}
            </span>
          ))}
        </div>
      </div>

      <ChevronRight className="w-4 h-4 text-[#CBD5E1] flex-shrink-0" />
    </motion.div>
  );
}

function ContactSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#F1F5F9] animate-pulse">
      <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 flex-shrink-0" />
      <div className="flex-1 space-y-1.5">
        <div className="h-4 w-24 bg-gray-100 dark:bg-gray-800 rounded" />
        <div className="h-3 w-36 bg-gray-100 dark:bg-gray-800 rounded" />
      </div>
    </div>
  );
}

export function ContactsScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const relLabel = useRelationLabel();
  const user = useEazo((s) => s.auth.user);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [relFilter, setRelFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"list" | "card" | "graph">("graph");
  const [showRelFilter, setShowRelFilter] = useState(false);
  const [fabVisible, setFabVisible] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastY = useRef(0);

  const load = useCallback(async () => {
    try {
      // 检测访客模式
      const isGuest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
      const endpoint = isGuest ? "/api/demo/contacts" : "/api/contacts";
      const res = isGuest ? await fetch(endpoint) : await request(endpoint);
      if (res.ok) setContacts(await res.json());
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = contacts.filter((c) => {
    const normalizedRel = ZH_TO_KEY[c.relation ?? ""] ?? c.relation ?? "";
    const matchRel = relFilter === "all" || normalizedRel === relFilter;
    const q = search.toLowerCase();
    const matchSearch = !q
      || c.name.toLowerCase().includes(q)
      || (c.context ?? "").toLowerCase().includes(q)
      || (c.company ?? "").toLowerCase().includes(q)
      || (c.tags ?? "").toLowerCase().includes(q);
    return matchRel && matchSearch;
  });

  // 按首字母分组
  const grouped = filtered.reduce<Record<string, Contact[]>>((acc, c) => {
    const key = /^[\u4e00-\u9fa5]/.test(c.name) ? "CJK" : (c.name[0]?.toUpperCase() ?? "#");
    (acc[key] = acc[key] || []).push(c);
    return acc;
  }, {});
  const groupKeys = Object.keys(grouped).sort((a, b) => a === "CJK" ? -1 : b === "CJK" ? 1 : a.localeCompare(b));

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const y = el.scrollTop;
    setFabVisible(y <= lastY.current || y < 60);
    lastY.current = y;
  };

  return (
    <div className="flex flex-col min-h-svh bg-[#F8FAFC] dark:bg-[#0F172A]">

      {/* Header */}
      <div className="px-4 pt-5 pb-3 flex justify-between items-center bg-white dark:bg-[#0F172A] sticky top-0 z-20 border-b border-[#F1F5F9] dark:border-[#1E293B]">
        <div className="flex items-center gap-2">
          <User className="w-5 h-5 text-[#0066FF]" strokeWidth={1.8} />
          <span className="text-[15px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">{t("relationNetwork")}</span>
          <span className="text-[12px] text-[#94A3B8]">{!loading && `· ${contacts.length}`}</span>
        </div>
        {/* View mode toggle */}
        <div className="flex bg-[#F1F5F9] dark:bg-[#1E293B] rounded-lg p-0.5">
          {([
            ["graph", "◎"],
            ["list",  "☰"],
            ["card",  "⊡"],
          ] as const).map(([m, icon]) => (
            <motion.button key={m} whileTap={{ scale: 0.93 }}
              onClick={() => setViewMode(m)}
              className={`px-2.5 py-1 rounded-md text-[13px] font-bold transition-colors ${viewMode === m ? "bg-white dark:bg-[#334155] shadow-sm text-[#0066FF]" : "text-[#94A3B8]"}`}>
              {icon}
            </motion.button>
          ))}
        </div>
      </div>

      {/* 搜索 + 筛选胶囊（非图谱模式才显示） */}
      {viewMode !== "graph" && (
        <div className="px-4 py-2.5 bg-white dark:bg-[#0F172A] border-b border-[#F1F5F9] dark:border-[#1E293B]">
          <div className="flex gap-2">
            <div className="flex-1 flex items-center gap-2 h-9 px-3 rounded-lg bg-[#F4F8FC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155]">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] flex-shrink-0" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchContactsPlaceholder")}
                className="flex-1 text-[13px] bg-transparent text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none" />
              {search && <button onClick={() => setSearch("")}><X className="w-3 h-3 text-[#94A3B8]" /></button>}
            </div>
            {/* 筛选胶囊 */}
            <div className="relative flex-shrink-0">
              <motion.button whileTap={{ scale: 0.93 }}
                onClick={() => setShowRelFilter(v => !v)}
                className="flex items-center gap-1.5 h-9 px-3 rounded-lg text-[12px] font-semibold border transition-all"
                style={relFilter !== "all"
                  ? { backgroundColor: "#0066FF", color: "#fff", borderColor: "transparent" }
                  : { backgroundColor: "#F4F8FC", color: "#475569", borderColor: "#E2E8F0" }
                }>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/>
                </svg>
                {relFilter !== "all" ? t(REL_TAB_ENTRIES.find(e=>e.key===relFilter)?.i18nKey as never || "contacts_all") : t("hub_filter_btn")}
              </motion.button>
              <AnimatePresence>
                {showRelFilter && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowRelFilter(false)} />
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -4 }}
                      transition={{ type: "spring" as const, stiffness: 500, damping: 40 }}
                      className="absolute right-0 top-11 z-50 w-32 bg-white dark:bg-[#1E293B] rounded-xl shadow-xl border border-[#E2E8F0] dark:border-[#334155] overflow-hidden py-1">
                      {REL_TAB_ENTRIES.map((entry) => (
                        <motion.button key={entry.key} whileTap={{ scale: 0.97 }}
                          onClick={() => { setRelFilter(entry.key); setShowRelFilter(false); }}
                          className="w-full flex items-center justify-between px-3.5 py-2.5 text-[13px] transition-colors"
                          style={relFilter === entry.key ? { color: "#0066FF" } : { color: "#475569" }}>
                          <span className="font-medium">{t(entry.i18nKey as never)}</span>
                          {relFilter === entry.key && (
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12"/>
                            </svg>
                          )}
                        </motion.button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}
      {/* 列表 / 图谱 */}
      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto bg-white dark:bg-[#0F172A] pb-24">
        {viewMode === "graph" ? (
          <RelationGraph />
        ) : viewMode === "card" ? (
          /* ── 卡片网格视图 ── */
          loading ? (
            <div className="grid grid-cols-2 gap-3 p-4">
              {[1,2,3,4].map(n => <div key={n} className="h-28 rounded-2xl bg-gray-100 dark:bg-[#1E293B] animate-pulse" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-20">
              <p className="text-sm text-[#94A3B8]">{search ? t("noContactsMatch") : t("noContactsYet")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 p-4">
              {filtered.map((c, i) => {
                const relKey2 = ZH_TO_KEY[c.relation ?? ""] ?? c.relation ?? "";
                const color = RELATION_COLORS[relKey2] ?? RELATION_COLORS[c.relation ?? ""] ?? "#94A3B8";
                return (
                  <motion.div key={c.id}
                    initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring" as const, stiffness: 400, damping: 40, delay: i * 0.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => router.push(`/contacts/${c.id}`)}
                    className="relative rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B] p-3.5 overflow-hidden cursor-pointer shadow-sm"
                  >
                    <div className="absolute top-0 right-0 w-12 h-12 rounded-bl-full opacity-10" style={{ backgroundColor: color }} />
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white mb-2"
                      style={{ backgroundColor: color }}>
                      {(c.name || "?")[0].toUpperCase()}
                    </div>
                    <p className="text-[13px] font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-tight truncate">{c.name}</p>
                    {c.relation && (
                      <span className="text-[10px] font-medium mt-0.5 inline-block" style={{ color }}>{relLabel(c.relation)}</span>
                    )}
                    {c.city && <p className="text-[10px] text-[#94A3B8] mt-1 truncate">📍 {c.city}</p>}
                  </motion.div>
                );
              })}
            </div>
          )
        ) : loading ? (
          <>{[1,2,3,4].map(n => <ContactSkeleton key={n} />)}</>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/20 flex items-center justify-center">
              <User className="w-6 h-6 text-[#0066FF]" strokeWidth={1.5} />
            </div>
            <p className="text-sm text-[#94A3B8]">{search ? t("noContactsMatch") : t("noContactsYet")}</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {groupKeys.map((key) => (
              <div key={key}>
                <div className="px-4 py-1.5 bg-[#F8FAFC] dark:bg-[#0F172A] border-b border-[#F1F5F9] dark:border-[#334155]">
                  <span className="text-[11px] font-bold text-[#94A3B8] uppercase">{key === "CJK" ? t("contacts_group") : key}</span>
                </div>
                {grouped[key].map((c, i) => (
                  <motion.div key={c.id}
                    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring" as const, stiffness: 400, damping: 40, delay: i * 0.02 }}>
                    <ContactRow contact={c} onClick={() => router.push(`/contacts/${c.id}`)} />
                  </motion.div>
                ))}
              </div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* FAB — 仅列表/卡片模式显示，图谱模式隐藏 */}
      <AnimatePresence>
        {fabVisible && viewMode !== "graph" && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 16 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring" as const, stiffness: 420, damping: 36 }}
            onClick={() => router.push("/contacts/new")}
            className="fixed bottom-20 right-4 z-30 w-12 h-12 rounded-full bg-[#0066FF] text-white shadow-lg shadow-blue-500/30 flex items-center justify-center md:bottom-6"
          >
            <Plus className="w-5 h-5" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
