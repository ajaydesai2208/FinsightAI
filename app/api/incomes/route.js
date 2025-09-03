import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { Incomes } from "@/utils/schema";
import { z } from "zod";
import { desc, getTableColumns, sql, eq } from "drizzle-orm";

export async function GET() {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;
    if (!email) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const result = await db
      .select({
        ...getTableColumns(Incomes),
        totalAmount: sql`SUM(CAST(${Incomes.amount} AS NUMERIC))`.mapWith(Number),
      })
      .from(Incomes)
      .where(eq(Incomes.createdBy, email))
      .groupBy(Incomes.id)
      .orderBy(desc(Incomes.id));

    return new Response(JSON.stringify({ data: result }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("GET /api/incomes error:", err);
    return new Response(JSON.stringify({ error: "Failed to load incomes" }), { status: 500 });
  }
}

export async function POST(req) {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;
    if (!email) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const body = await req.json().catch(() => ({}));
    const schema = z.object({ name: z.string().min(1), amount: z.coerce.number().nonnegative(), icon: z.string().optional() });
    const parsed = schema.safeParse(body);
    if (!parsed.success) return new Response(JSON.stringify({ error: "Invalid payload" }), { status: 400 });
    const { name, amount, icon } = parsed.data;

    const inserted = await db
      .insert(Incomes)
      .values({ name: String(name), amount: Number(amount), icon: icon ? String(icon) : null, createdBy: email })
      .returning({ id: Incomes.id });

    return new Response(JSON.stringify({ id: inserted?.[0]?.id }), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("POST /api/incomes error:", err);
    return new Response(JSON.stringify({ error: "Failed to create income" }), { status: 500 });
  }
}


