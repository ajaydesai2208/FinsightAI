import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { Budgets, Expenses } from "@/utils/schema";
import { eq, getTableColumns, sql } from "drizzle-orm";

export async function GET() {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;

    const rows = await db
      .select({
        ...getTableColumns(Budgets),
        actualSpent: sql`COALESCE(SUM(${Expenses.amount}), 0)`.mapWith(Number),
        totalItems: sql`COUNT(${Expenses.id})`.mapWith(Number),
      })
      .from(Budgets)
      .leftJoin(Expenses, eq(Budgets.id, Expenses.budgetId))
      .where(eq(Budgets.createdBy, email || userId))
      .groupBy(Budgets.id);

    const data = rows.map((b) => ({
      id: b.id,
      name: b.name,
      amount: Number(b.amount),
      icon: b.icon,
      actualSpent: Number(b.actualSpent || 0),
      remaining: Math.max(Number(b.amount) - Number(b.actualSpent || 0), 0),
      totalItems: b.totalItems,
    }));

    const totals = data.reduce(
      (acc, b) => {
        acc.totalBudget += b.amount;
        acc.totalSpent += b.actualSpent;
        return acc;
      },
      { totalBudget: 0, totalSpent: 0 }
    );
    totals.remaining = Math.max(totals.totalBudget - totals.totalSpent, 0);

    return new Response(JSON.stringify({ data, totals }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    console.error("GET /api/summary/budgets error:", err);
    return new Response(JSON.stringify({ error: "Failed to load budget summary" }), { status: 500 });
  }
}


