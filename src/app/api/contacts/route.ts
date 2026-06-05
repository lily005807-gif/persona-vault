import { requireAuth } from "@/lib/auth";
import { getContactsByUser, createContact } from "@/lib/db/queries/contacts";
import { NextRequest, NextResponse } from "next/server";

// GET /api/contacts - 获取当前用户所有关系人
export async function GET(request: NextRequest) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const data = await getContactsByUser(userId);
  return NextResponse.json(data);
}

// POST /api/contacts - 新建关系人
export async function POST(request: NextRequest) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const body = await request.json();
  const contact = await createContact(userId, {
    name: body.name,
    relation: body.relation ?? "陌生人",
    context: body.context ?? null,
    avatar: body.avatar ?? null,
    phone: body.phone ?? null,
    email: body.email ?? null,
    company: body.company ?? null,
    city: body.city ?? null,
    birthday: body.birthday ?? null,
    tags: body.tags ?? null,
    privateNotes: body.privateNotes ?? null,
    wechat: body.wechat ?? null,
    instagram: body.instagram ?? null,
  });
  return NextResponse.json(contact, { status: 201 });
}
