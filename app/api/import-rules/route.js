import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { ImportRules } from "@/utils/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const { userId } = auth();
  if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  const user = await clerkClient.users.getUser(userId);
  const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;
  const rules = await db.select().from(ImportRules).where(eq(ImportRules.userId, email || userId));
  return new Response(JSON.stringify({ data: rules }), { status: 200, headers: { "Content-Type": "application/json" } });
}

export async function POST(req) {
  const { userId } = auth();
  if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  const user = await clerkClient.users.getUser(userId);
  const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;
  const body = await req.json().catch(() => ({}));
  const { matchType, matchValue, budgetId } = body || {};
  if (!matchType || !matchValue || !budgetId) {
    return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400 });
  }
  const inserted = await db.insert(ImportRules).values({ userId: email || userId, matchType, matchValue, budgetId }).returning({ id: ImportRules.id });
  return new Response(JSON.stringify({ id: inserted?.[0]?.id }), { status: 201, headers: { "Content-Type": "application/json" } });
}

export async function DELETE(req) {
  const { userId } = auth();
  if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return new Response(JSON.stringify({ error: "Missing id" }), { status: 400 });
  await db.delete(ImportRules).where(eq(ImportRules.id, Number(id)));
  return new Response(null, { status: 204 });
}


