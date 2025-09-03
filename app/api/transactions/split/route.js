import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { Expenses, BankTransactions } from "@/utils/schema";
import { eq } from "drizzle-orm";

// Body: { transactionId, splits: [{ name, amount, budgetId, date }] }
export async function POST(req) {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const body = await req.json().catch(() => ({}));
    const { transactionId, splits } = body || {};
    if (!transactionId || !Array.isArray(splits) || !splits.length) {
      return new Response(JSON.stringify({ error: "Invalid payload" }), { status: 400 });
    }
    for (const s of splits) {
      await db.insert(Expenses).values({ name: s.name || "Split", amount: Number(s.amount || 0), budgetId: Number(s.budgetId), createdAt: s.date || new Date().toISOString().slice(0, 10), sourceTxnId: String(transactionId) });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("split error:", err);
    return new Response(JSON.stringify({ error: "Failed to split transaction" }), { status: 500 });
  }
}


