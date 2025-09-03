import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { BankTransactions } from "@/utils/schema";
import { and, eq, gte, lte } from "drizzle-orm";

export async function GET(req) {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;

    const { searchParams } = new URL(req.url);
    const month = Number(searchParams.get("month")) || new Date().getMonth() + 1; // 1-12
    const year = Number(searchParams.get("year")) || new Date().getFullYear();
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);

    const txns = await db
      .select({ amount: BankTransactions.amount, date: BankTransactions.date, category: BankTransactions.category })
      .from(BankTransactions)
      .where(and(eq(BankTransactions.userId, email || userId), gte(BankTransactions.date, start), lte(BankTransactions.date, end)));

    const income = txns.filter(t => Number(t.amount) < 0).reduce((s,t)=> s + Math.abs(Number(t.amount)), 0);
    const spend = txns.filter(t => Number(t.amount) > 0).reduce((s,t)=> s + Number(t.amount), 0);

    return new Response(JSON.stringify({ month, year, income, spend }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    console.error("GET /api/summary/monthly error:", err);
    return new Response(JSON.stringify({ error: "Failed to load monthly summary" }), { status: 500 });
  }
}


