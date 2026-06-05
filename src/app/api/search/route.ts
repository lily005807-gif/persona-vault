import { requireAuth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { personas } from "@/lib/db/schema/personas";
import { contacts } from "@/lib/db/schema/contacts";
import { events } from "@/lib/db/schema/events";
import { ilike, or, eq, and } from "drizzle-orm";

// GET /api/search?q=keyword&type=all|persona|contact|event
export async function GET(request: NextRequest) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const type = searchParams.get("type") ?? "all";

  if (!q || q.length < 1) return NextResponse.json({ personas: [], contacts: [], events: [] });

  const pattern = `%${q}%`;

  const [matchPersonas, matchContacts, matchEvents] = await Promise.all([
    // 分身搜索
    (type === "all" || type === "persona")
      ? db.select().from(personas).where(and(
          eq(personas.userId, userId),
          or(
            ilike(personas.alias, pattern),
            ilike(personas.name, pattern),
            ilike(personas.occupation, pattern),
            ilike(personas.city, pattern),
            ilike(personas.backstory, pattern),
          )
        )).limit(10)
      : Promise.resolve([]),

    // 关系人搜索
    (type === "all" || type === "contact")
      ? db.select().from(contacts).where(and(
          eq(contacts.userId, userId),
          or(
            ilike(contacts.name, pattern),
            ilike(contacts.context, pattern),
            ilike(contacts.company, pattern),
            ilike(contacts.tags, pattern),
            ilike(contacts.privateNotes, pattern),
          )
        )).limit(10)
      : Promise.resolve([]),

    // 事件/说辞搜索（逆向：通过说过的话找关系人）
    (type === "all" || type === "event")
      ? db.select().from(events).where(and(
          eq(events.userId, userId),
          or(
            ilike(events.content, pattern),
            ilike(events.itemName, pattern),
          )
        )).limit(10)
      : Promise.resolve([]),
  ]);

  return NextResponse.json({
    personas: matchPersonas,
    contacts: matchContacts,
    events: matchEvents,
    total: matchPersonas.length + matchContacts.length + matchEvents.length,
  });
}
