"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { request } from "@/lib/api/request";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/useI18n";

interface GNode { id: string; type: "persona"|"contact"; label: string; subLabel: string; color: string; }
interface GEdge { id: string; source: string; target: string; label: string; }
interface Pos { x: number; y: number; }

const PR = 26, CR = 18;
const W = 370, H = 420;

function runLayout(nodes: GNode[], edges: GEdge[]): Record<string, Pos> {
  // 初始位置：分身居中环，联系人外环
  const pos: Record<string, { x:number; y:number; vx:number; vy:number }> = {};
  const personas = nodes.filter(n => n.type === "persona");
  const contacts = nodes.filter(n => n.type === "contact");
  const cx = W/2, cy = H/2;

  personas.forEach((p, i) => {
    const a = (i / Math.max(personas.length, 1)) * 2 * Math.PI - Math.PI/2;
    const r = personas.length > 1 ? 65 : 0;
    pos[p.id] = { x: cx + r*Math.cos(a), y: cy + r*Math.sin(a), vx:0, vy:0 };
  });
  contacts.forEach((c, i) => {
    const a = (i / Math.max(contacts.length, 1)) * 2 * Math.PI - Math.PI/2;
    const r = 150;
    pos[c.id] = { x: cx + r*Math.cos(a), y: cy + r*Math.sin(a), vx:0, vy:0 };
  });

  // 跑 120 步力导向，完全同步，不触发 React render
  for (let step = 0; step < 120; step++) {
    const f: Record<string, { fx:number; fy:number }> = {};
    nodes.forEach(n => { f[n.id] = { fx:0, fy:0 }; });

    // 斥力
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i+1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const dx = pos[b.id].x - pos[a.id].x;
        const dy = pos[b.id].y - pos[a.id].y;
        const d = Math.max(Math.sqrt(dx*dx+dy*dy), 1);
        const force = 3000 / (d*d);
        f[a.id].fx -= force*(dx/d); f[a.id].fy -= force*(dy/d);
        f[b.id].fx += force*(dx/d); f[b.id].fy += force*(dy/d);
      }
    }
    // 弹力
    edges.forEach(e => {
      const s = pos[e.source], t = pos[e.target];
      if (!s || !t) return;
      const dx = t.x-s.x, dy = t.y-s.y;
      const d = Math.sqrt(dx*dx+dy*dy)||1;
      const force = 0.05*(d-130);
      f[e.source].fx += force*(dx/d); f[e.source].fy += force*(dy/d);
      f[e.target].fx -= force*(dx/d); f[e.target].fy -= force*(dy/d);
    });
    // 中心引力
    nodes.forEach(n => {
      f[n.id].fx += (cx - pos[n.id].x) * 0.008;
      f[n.id].fy += (cy - pos[n.id].y) * 0.008;
    });
    // 积分
    nodes.forEach(n => {
      pos[n.id].vx = (pos[n.id].vx + f[n.id].fx) * 0.8;
      pos[n.id].vy = (pos[n.id].vy + f[n.id].fy) * 0.8;
      pos[n.id].x = Math.max(36, Math.min(W-36, pos[n.id].x + pos[n.id].vx));
      pos[n.id].y = Math.max(36, Math.min(H-36, pos[n.id].y + pos[n.id].vy));
    });
  }
  // 只返回 x,y
  const result: Record<string, Pos> = {};
  nodes.forEach(n => { result[n.id] = { x: pos[n.id].x, y: pos[n.id].y }; });
  return result;
}

export function RelationGraph() {
  const router = useRouter();
  const { t } = useI18n();
  const [nodes, setNodes] = useState<GNode[]>([]);
  const [edges, setEdges] = useState<GEdge[]>([]);
  const [pos, setPos] = useState<Record<string, Pos>>({});
  const [conflictIds, setConflictIds] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<GNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // pan + zoom
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState<Pos>({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const panRef = useRef({ dragging: false, sx: 0, sy: 0, ox: 0, oy: 0 });

  useEffect(() => {
    (async () => {
      try {
        const guest = typeof window !== "undefined" && !!localStorage.getItem("pv_guest_id");
        const url = guest ? "/api/demo/graph" : "/api/graph";
        const res = guest ? await fetch(url) : await request(url);
        if (!res.ok) { setError(`API Error: ${res.status}`); return; }
        const data = await res.json();
        const ns: GNode[] = data.nodes ?? [];
        const es: GEdge[] = data.edges ?? [];

        // 检测冲突：同一个 contact 连了多个 persona
        const contactPersonaCnt: Record<string, number> = {};
        es.forEach(e => {
          const cId = e.source.startsWith("contact-") ? e.source
            : e.target.startsWith("contact-") ? e.target : null;
          if (cId) contactPersonaCnt[cId] = (contactPersonaCnt[cId] ?? 0) + 1;
        });
        setConflictIds(new Set(Object.keys(contactPersonaCnt).filter(k => contactPersonaCnt[k] > 1)));

        // 同步力导向计算，完成后一次性 setState
        const layout = runLayout(ns, es);
        setNodes(ns);
        setEdges(es);
        setPos(layout);
      } catch (e) {
        setError(String(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []); // 只跑一次

  // 鼠标拖拽
  const onMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    const t = e.target as Element;
    if (t.tagName === "circle" || t.tagName === "text") return;
    panRef.current = { dragging: true, sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
  };
  const onMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!panRef.current.dragging) return;
    setPan({ x: panRef.current.ox + e.clientX - panRef.current.sx, y: panRef.current.oy + e.clientY - panRef.current.sy });
  };
  const onMouseUp = () => { panRef.current.dragging = false; };

  // 触摸拖拽
  const touchRef = useRef({ x: 0, y: 0, ox: 0, oy: 0, pinchDist: 0 });
  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, ox: pan.x, oy: pan.y, pinchDist: 0 };
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchRef.current.pinchDist = Math.sqrt(dx*dx + dy*dy);
    }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const dx = e.touches[0].clientX - touchRef.current.x;
      const dy = e.touches[0].clientY - touchRef.current.y;
      setPan({ x: touchRef.current.ox + dx, y: touchRef.current.oy + dy });
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const d = Math.sqrt(dx*dx+dy*dy);
      if (touchRef.current.pinchDist > 0) {
        setScale(s => Math.max(0.4, Math.min(3, s * (d / touchRef.current.pinchDist))));
      }
      touchRef.current.pinchDist = d;
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setScale(s => Math.max(0.4, Math.min(3, s - e.deltaY * 0.001)));
  };

  if (loading) return (
    <div className="flex items-center justify-center" style={{ height: "360px" }}>
      <div className="w-5 h-5 border-2 border-[#3B82F6] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center gap-2 py-16 px-6 text-center">
      <p className="text-sm text-[#EF4444]">Graph load failed</p>
      <p className="text-xs text-[#94A3B8]">{error}</p>
    </div>
  );

  if (nodes.length === 0) return (
    <div className="flex flex-col items-center gap-3 py-16 px-6 text-center">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="1.5">
        <circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/>
        <path d="M12 7v4M5 17l5-4M19 17l-5-4"/>
      </svg>
      <p className="text-sm text-[#94A3B8]">{t("graph_no_data")}</p>
    </div>
  );

  return (
    <div className="relative bg-white select-none" style={{ height: "calc(100svh - 200px)", minHeight: "360px" }}>
      <style>{`
        @keyframes flowDash { to { stroke-dashoffset: -20; } }
        .edge-flow { animation: flowDash 0.8s linear infinite; }
      `}</style>
      {/* 缩放控制 */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-px bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        {[
          { label: "+", fn: () => setScale(s => Math.min(3, s+0.25)) },
          { label: "−", fn: () => setScale(s => Math.max(0.4, s-0.25)) },
          { label: "⊙", fn: () => { setScale(1); setPan({ x:0, y:0 }); } },
        ].map(({ label, fn }) => (
          <button key={label} onClick={fn}
            className="w-8 h-8 flex items-center justify-center text-[#475569] hover:bg-[#F4F8FC] text-sm font-bold border-b border-[#F1F5F9] last:border-0">
            {label}
          </button>
        ))}
      </div>

      {/* 图例 */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-1.5 bg-white/95 rounded-xl border border-[#E2E8F0] shadow-sm p-2">
        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-full border-2 bg-[#EFF6FF] border-[#3B82F6]" />
          <span className="text-[10px] text-[#475569]">{t("graph_legend_persona")}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-full border bg-[#F8FAFC] border-[#CBD5E1]" />
          <span className="text-[10px] text-[#475569]">{t("graph_legend_contact")}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-full border-2 bg-[#FFFBEB] border-[#F59E0B]" />
          <span className="text-[10px] text-[#D97706]">{t("graph_legend_conflict")}</span>
        </div>
      </div>

      {/* SVG 画布 */}
      <svg
        ref={svgRef}
        width="100%" height="100%"
        viewBox={`0 0 ${W} ${H}`}
        style={{ touchAction: "none", cursor: "grab" }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onWheel={onWheel}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
      >
        <g transform={`translate(${pan.x},${pan.y}) scale(${scale})`}
          style={{ transformOrigin: `${W/2}px ${H/2}px` }}>

          {/* 背景点阵 */}
          {Array.from({ length: 13 }, (_, i) =>
            Array.from({ length: 15 }, (_, j) => (
              <circle key={`${i}-${j}`} cx={i*30} cy={j*30} r="1" fill="#F1F5F9" />
            ))
          )}

          {/* 边 */}
          {edges.map(e => {
            const s = pos[e.source], t = pos[e.target];
            if (!s || !t) return null;
            const conflict = conflictIds.has(e.source) || conflictIds.has(e.target);
            // 选中相关边判断
            const isRelated = selected
              ? e.source === selected.id || e.target === selected.id
              : false;
            const hasSel = !!selected;
            const mx = (s.x+t.x)/2, my = (s.y+t.y)/2;
            // 颜色：选中相关=蓝色流动，冲突=黄色，普通=灰色；有选中时非相关边淡化
            const strokeColor = isRelated ? "#0066FF" : conflict ? "#FCD34D" : "#E2E8F0";
            const opacity = hasSel && !isRelated ? 0.15 : 1;
            const dashArray = isRelated ? "6 4" : conflict ? "5 3" : undefined;
            return (
              <g key={e.id} style={{ opacity }}>
                {/* 底层宽线增加点击区域 */}
                <line x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                  stroke="transparent" strokeWidth={12} />
                {/* 主边线 */}
                <line x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                  stroke={strokeColor}
                  strokeWidth={isRelated ? 2 : conflict ? 1.5 : 1}
                  strokeDasharray={dashArray}
                  strokeDashoffset={0}
                  className={isRelated ? "edge-flow" : undefined}
                />
                {/* 相关边上的箭头光点 */}
                {isRelated && (() => {
                  const dx = t.x - s.x, dy = t.y - s.y;
                  const len = Math.sqrt(dx*dx+dy*dy) || 1;
                  const mx2 = s.x + dx*0.5, my2 = s.y + dy*0.5;
                  return <circle cx={mx2} cy={my2} r={3} fill="#0066FF" opacity={0.7} />;
                })()}
                {e.label && (
                  <text x={mx} y={my-5} textAnchor="middle" fontSize="7.5"
                    fill={isRelated ? "#0066FF" : "#B0BAC9"}
                    fontWeight={isRelated ? "600" : "normal"}
                    style={{ pointerEvents: "none" }}>
                    {e.label.length > 8 ? e.label.slice(0,8)+"…" : e.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* 节点 */}
          {nodes.map(node => {
            const p = pos[node.id];
            if (!p) return null;
            const r = node.type === "persona" ? PR : CR;
            const isPersona = node.type === "persona";
            const conflict = conflictIds.has(node.id);
            const isSel = selected?.id === node.id;
            // 相邻节点判断
            const isNeighbor = selected
              ? edges.some(e =>
                  (e.source === selected.id && e.target === node.id) ||
                  (e.target === selected.id && e.source === node.id))
              : false;
            const hasSel = !!selected;
            const nodeOpacity = hasSel && !isSel && !isNeighbor ? 0.2 : 1;

            const fill = isPersona ? "#EFF6FF" : conflict ? "#FFFBEB" : "#F8FAFC";
            const stroke = isSel ? "#0066FF" : isNeighbor ? "#0066FF" : isPersona ? "#3B82F6" : conflict ? "#F59E0B" : "#CBD5E1";
            const textColor = isPersona ? "#1D4ED8" : conflict ? "#D97706" : "#475569";

            return (
              <g key={node.id} style={{ cursor: "pointer", opacity: nodeOpacity, transition: "opacity 0.2s" }}
                onClick={() => setSelected(prev => prev?.id === node.id ? null : node)}>
                {isSel && <circle cx={p.x} cy={p.y} r={r+7} fill="none" stroke={stroke} strokeWidth="1" opacity=".3" strokeDasharray="4 2"/>}
                {conflict && <circle cx={p.x} cy={p.y} r={r+4} fill="none" stroke="#F59E0B" strokeWidth="1" opacity=".25"/>}
                <circle cx={p.x} cy={p.y} r={r} fill={fill} stroke={stroke} strokeWidth={isSel ? 2 : 1.2}/>
                {isPersona && <circle cx={p.x} cy={p.y} r={r-8} fill={stroke} opacity=".12"/>}
                <text x={p.x} y={p.y+1} textAnchor="middle" dominantBaseline="middle"
                  fontSize={isPersona ? 9 : 8} fontWeight="600" fill={textColor}
                  style={{ pointerEvents: "none" }}>
                  {node.label.length > 4 ? node.label.slice(0,4)+"…" : node.label}
                </text>
                <text x={p.x} y={p.y+r+12} textAnchor="middle" fontSize="7.5" fill="#94A3B8"
                  style={{ pointerEvents: "none" }}>
                  {node.subLabel}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* 选中节点面板 */}
      <AnimatePresence>
        {selected && (() => {
          // 从 edges 提取当前节点的相邻节点
          const neighborIds = edges
            .filter(e => e.source === selected.id || e.target === selected.id)
            .map(e => e.source === selected.id ? e.target : e.source);
          const neighbors = nodes.filter(n => neighborIds.includes(n.id));
          return (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
            transition={{ type: "spring" as const, stiffness: 400, damping: 38 }}
            className="absolute bottom-0 left-0 right-0 bg-white border-t border-[#E2E8F0] px-4 py-3 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[14px] font-bold text-[#0F172A]">{selected.label}</p>
                <p className="text-[11px] text-[#94A3B8]">
                  {selected.type === "persona" ? t("graph_persona_node") : t("graph_contact_node")} · {selected.subLabel}
                  {conflictIds.has(selected.id) && <span className="ml-1.5 text-[#D97706] font-semibold">{t("graph_conflict_warn")}</span>}
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="text-[#94A3B8] text-[18px] leading-none">×</button>
            </div>

            {/* 绑定关系展示 */}
            {neighbors.length > 0 && (
              <div>
                <p className="text-[10px] text-[#94A3B8] font-semibold uppercase mb-1.5">
                  {selected.type === "persona" ? t("graph_bound_contacts") : t("graph_bound_personas")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {neighbors.map(n => (
                    <motion.button key={n.id} whileTap={{ scale: 0.95 }}
                      onClick={() => setSelected(n)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border"
                      style={{ color: n.color, borderColor: n.color + "33", background: n.color + "11" }}>
                      {n.label}
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <motion.button whileTap={{ scale: 0.96 }}
                onClick={() => router.push(selected.type === "persona"
                  ? `/personas/${selected.id.replace("persona-","")}`
                  : `/contacts/${selected.id.replace("contact-","")}` )}
                className="flex-1 py-2 rounded-xl text-[12px] font-semibold bg-[#0066FF] text-white">
                {t("graph_view_detail")}
              </motion.button>
              {conflictIds.has(selected.id) && (
                <motion.button whileTap={{ scale: 0.96 }}
                  onClick={() => router.push(`/contacts/${selected.id.replace("contact-","")}?ai=conflict`)}
                  className="flex-1 py-2 rounded-xl text-[12px] font-semibold bg-[#FEF3C7] text-[#D97706] border border-amber-200">
                  {t("graph_ai_check")}
                </motion.button>
              )}
              {selected.type === "persona" && (
                <motion.button whileTap={{ scale: 0.96 }}
                  onClick={() => router.push(`/personas/${selected.id.replace("persona-","")}/edit`)}
                  className="flex-1 py-2 rounded-xl text-[12px] font-semibold bg-[#F5F3FF] text-[#7C3AED] border border-purple-100">
                  {t("graph_polish_persona")}
                </motion.button>
              )}
            </div>
          </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
