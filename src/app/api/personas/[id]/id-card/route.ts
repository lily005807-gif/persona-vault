import { requireAuth } from "@/lib/auth";
import { getPersonaById } from "@/lib/db/queries/personas";
import { db } from "@/lib/db/client";
import { personas as personasTable } from "@/lib/db/schema/personas";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

const TYPE_LABELS: Record<string, string> = {
  daily: "Daily Privacy", dating: "Dating", larp: "LARP", work: "Workplace", other: "Other",
};
const TYPE_COLORS: Record<string, string> = {
  daily: "#1A3A6B", dating: "#7A3D00", larp: "#3D1A7A", work: "#1A5C3A", other: "#3A3A3A",
};

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function buildSvg(persona: {
  id: number; alias: string | null; name: string; type: string;
  occupation?: string | null; city?: string | null; age?: string | null;
  badge?: string | null; faction?: string | null; backstory?: string | null;
}) {
  const color = TYPE_COLORS[persona.type] ?? "#3A3A3A";
  const typeLabel = TYPE_LABELS[persona.type] ?? "Other";
  const alias = esc(persona.alias || persona.name);
  const dossierNo = `DOSSIER NO. DS-${String(persona.id).padStart(4, "0")}`;
  const dateStr = new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" });

  const W = 340, H = 480;
  const PAPER = "#F5EDDA";
  const PAPER2 = "#EDE0C4";
  const INK = "#2C1810";
  const FAINT = "#8B6914";

  const HOLES = 12;
  const holes = Array.from({ length: HOLES }, (_, i) => {
    const cx = Math.round((W / (HOLES + 1)) * (i + 1));
    return `<circle cx="${cx}" cy="20" r="6" fill="${PAPER2}" stroke="#B8965A" stroke-width="1"/>`;
  }).join("\n  ");

  const zigCount = 34;
  const zigW = W / zigCount;
  let zigPath = `M0,38`;
  for (let i = 0; i <= zigCount; i++) {
    zigPath += ` L${i * zigW},${i % 2 === 0 ? 32 : 42}`;
  }
  zigPath += ` L${W},38 L${W},48 L0,48 Z`;

  const fields: { label: string; value: string }[] = [];
  if (persona.occupation) fields.push({ label: "Occupation", value: esc(persona.occupation) });
  if (persona.city) fields.push({ label: "Location", value: esc(persona.city) });
  if (persona.age) fields.push({ label: "Age", value: `${persona.age} y.o.` });
  if (persona.badge) fields.push({ label: "Classification", value: esc(persona.badge) });
  if (persona.faction) fields.push({ label: "Faction", value: esc(persona.faction) });

  const leftFields = fields.filter((_, i) => i % 2 === 0);
  const rightFields = fields.filter((_, i) => i % 2 !== 0);
  const maxRows = Math.max(leftFields.length, rightFields.length);

  const fieldRows = Array.from({ length: maxRows }, (_, i) => {
    const ly = 190 + i * 44;
    const lf = leftFields[i];
    const rf = rightFields[i];
    return `
  ${lf ? `<text x="24" y="${ly}" font-family="Arial,sans-serif" font-size="8" font-weight="700" fill="${FAINT}">${lf.label}</text>
  <text x="24" y="${ly + 15}" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="${INK}">${lf.value}</text>
  <line x1="24" y1="${ly + 19}" x2="155" y2="${ly + 19}" stroke="${FAINT}" stroke-width="0.5"/>` : ""}
  ${rf ? `<text x="180" y="${ly}" font-family="Arial,sans-serif" font-size="8" font-weight="700" fill="${FAINT}">${rf.label}</text>
  <text x="180" y="${ly + 15}" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="${INK}">${rf.value}</text>
  <line x1="180" y1="${ly + 19}" x2="316" y2="${ly + 19}" stroke="${FAINT}" stroke-width="0.5"/>` : ""}`;
  }).join("");

  const backstoryY = 190 + maxRows * 44 + 12;
  const backstoryBlock = persona.backstory ? `
  <rect x="24" y="${backstoryY}" width="${W - 48}" height="1.5" fill="${FAINT}" opacity="0.4"/>
  <text x="24" y="${backstoryY + 14}" font-family="Arial,sans-serif" font-size="8" font-weight="700" fill="${FAINT}">PERSONA NOTES</text>
  <rect x="24" y="${backstoryY + 20}" width="3" height="52" fill="${color}" opacity="0.6"/>
  <text x="34" y="${backstoryY + 34}" font-family="Arial,sans-serif" font-size="11" fill="${INK}" opacity="0.85">${esc(persona.backstory).slice(0, 55)}</text>
  <text x="34" y="${backstoryY + 50}" font-family="Arial,sans-serif" font-size="11" fill="${INK}" opacity="0.85">${esc(persona.backstory).slice(55, 108)}${persona.backstory.length > 108 ? "…" : ""}</text>` : "";

  const tagsY = backstoryY + (persona.backstory ? 86 : 8);
  const tagLabels = ["CLASSIFIED", "AUTHORIZED", "ISOLATED", typeLabel.slice(0, 4)];
  const tagsBlock = tagLabels.map((t, i) => {
    const tx = 24 + i * 76;
    return `<rect x="${tx}" y="${tagsY}" width="68" height="18" rx="2" fill="${color}" opacity="${0.1 + i * 0.04}"/>
  <text x="${tx + 34}" y="${tagsY + 12}" text-anchor="middle" font-family="Arial,sans-serif" font-size="9" font-weight="700" fill="${color}">${t}</text>`;
  }).join("\n  ");

  const footerY = H - 36;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="aged" cx="50%" cy="50%" r="70%">
      <stop offset="0%" stop-color="${PAPER}" stop-opacity="0"/>
      <stop offset="100%" stop-color="#B8965A" stop-opacity="0.18"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="${PAPER}" rx="4"/>
  <rect width="${W}" height="${H}" fill="url(#aged)" rx="4"/>
  <rect width="${W}" height="40" fill="${PAPER2}" rx="4"/>
  <rect y="36" width="${W}" height="4" fill="${PAPER2}"/>
  ${holes}
  <path d="${zigPath}" fill="${PAPER2}" opacity="0.7"/>
  <rect x="0" y="48" width="${W}" height="28" fill="${color}"/>
  <text x="16" y="67" font-family="Arial,sans-serif" font-size="12" font-weight="700" fill="white" letter-spacing="2">${typeLabel}</text>
  <text x="${W - 16}" y="67" text-anchor="end" font-family="Arial,sans-serif" font-size="9" fill="rgba(255,255,255,0.7)">${dossierNo}</text>
  <text x="${W / 2}" y="${H / 2 + 20}" text-anchor="middle" font-family="Arial,sans-serif"
    font-size="40" font-weight="900" fill="${color}" opacity="0.055"
    transform="rotate(-30,${W / 2},${H / 2})">CLASSIFIED</text>
  <text x="24" y="108" font-family="Arial,sans-serif" font-size="8" font-weight="700" fill="${FAINT}" letter-spacing="1.5">CODE NAME</text>
  <text x="24" y="136" font-family="Arial,sans-serif" font-size="28" font-weight="900" fill="${INK}">${alias}</text>
  <line x1="24" y1="144" x2="${W - 24}" y2="144" stroke="${FAINT}" stroke-width="0.8"/>
  <text x="${W - 24}" y="108" text-anchor="end" font-family="Arial,sans-serif" font-size="7" fill="${FAINT}" opacity="0.6">████ ████ ███ ██████</text>
  ${fieldRows}
  ${backstoryBlock}
  ${tagsBlock}
  <line x1="24" y1="${footerY - 8}" x2="${W - 24}" y2="${footerY - 8}" stroke="${FAINT}" stroke-width="0.5" opacity="0.5"/>
  <text x="24" y="${footerY + 6}" font-family="Arial,sans-serif" font-size="7.5" fill="${FAINT}" opacity="0.8">Issued: ${dateStr}</text>
  <text x="${W - 24}" y="${footerY + 6}" text-anchor="end" font-family="Arial,sans-serif" font-size="7.5" fill="${FAINT}" opacity="0.8">Persona Vault · CLASSIFIED</text>
</svg>`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // 访客模式：query param 带 guest=1
  const isGuest = request.nextUrl.searchParams.get("guest") === "1";
  let persona;

  if (isGuest) {
    const rows = await db.select().from(personasTable).where(eq(personasTable.id, Number(id)));
    persona = rows[0] ?? null;
  } else {
    const auth = requireAuth(request);
    if (!auth.ok) return auth.response;
    const { id: userId } = auth.user;
    persona = await getPersonaById(Number(id), userId);
  }

  if (!persona) return NextResponse.json({ error: "Persona not found" }, { status: 404 });

  const svg = buildSvg(persona);
  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Disposition": `inline; filename="dossier-${id}.svg"`,
    },
  });
}
