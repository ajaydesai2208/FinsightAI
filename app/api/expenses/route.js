import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { Budgets, Expenses } from "@/utils/schema";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";

export async function GET(req) {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;
    if (!email) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const { searchParams } = new URL(req.url);
    const budgetId = searchParams.get("budgetId");

    let query = db
      .select({ id: Expenses.id, name: Expenses.name, amount: Expenses.amount, createdAt: Expenses.createdAt })
      .from(Budgets)
      .rightJoin(Expenses, eq(Budgets.id, Expenses.budgetId))
      .where(eq(Budgets.createdBy, email))
      .orderBy(desc(Expenses.id));

    if (budgetId) {
      // filter by specific budget id
      query = db
        .select({ id: Expenses.id, name: Expenses.name, amount: Expenses.amount, createdAt: Expenses.createdAt })
        .from(Budgets)
        .rightJoin(Expenses, eq(Budgets.id, Expenses.budgetId))
        .where(eq(Budgets.createdBy, email))
        .where(eq(Expenses.budgetId, Number(budgetId)))
        .orderBy(desc(Expenses.id));
    }

    const result = await query;
    return new Response(JSON.stringify({ data: result }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("GET /api/expenses error:", err);
    return new Response(JSON.stringify({ error: "Failed to load expenses" }), { status: 500 });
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
    const schema = z.object({
      name: z.string().min(1),
      amount: z.coerce.number().nonnegative(),
      budgetId: z.coerce.number().int().positive(),
      createdAt: z.string().min(1),
    });
    const parsed = schema.safeParse(body);
    if (!parsed.success) return new Response(JSON.stringify({ error: "Invalid payload" }), { status: 400 });
    const { name, amount, budgetId, createdAt } = parsed.data;

    const inserted = await db
      .insert(Expenses)
      .values({ name: String(name), amount: Number(amount), budgetId: Number(budgetId), createdAt: new Date(createdAt) })
      .returning({ id: Expenses.id });

    return new Response(JSON.stringify({ id: inserted?.[0]?.id }), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("POST /api/expenses error:", err);
    return new Response(JSON.stringify({ error: "Failed to create expense" }), { status: 500 });
  }
}


