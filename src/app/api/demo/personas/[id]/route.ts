import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { personas } from "@/lib/db/schema/personas";
import { eq } from "drizzle-orm";

const DEMO_USER_ID = "test-user-seed-001";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [persona] = await db.select().from(personas)
    .where(eq(personas.id, Number(id)));
  if (!persona || persona.userId !== DEMO_USER_ID) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  return NextResponse.json(persona);
}
