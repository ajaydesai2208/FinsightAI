import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { BankTransactions, Budgets, Expenses, ImportRules } from "@/utils/schema";
import { and, eq, like } from "drizzle-orm";

// naive auto-mapper: debits -> Expenses, assign to a budget by fuzzy name/category
export async function POST() {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;

    // load budgets and transactions not yet mapped
    const budgets = await db.select().from(Budgets).where(eq(Budgets.createdBy, email || userId));
    const rules = await db.select().from(ImportRules).where(eq(ImportRules.userId, email || userId));
    const txns = await db.select().from(BankTransactions).where(eq(BankTransactions.userId, email || userId));

    let created = 0;
    for (const t of txns) {
      // skip credits (positive amounts) for expenses; treat negatives as spend
      const amt = Number(t.amount);
      if (amt <= 0) continue;

      // check if already mapped
      const existing = await db
        .select({ id: Expenses.id })
        .from(Expenses)
        .where(eq(Expenses.sourceTxnId, t.transactionId));
      if (existing?.length) continue;

      // pick a budget by simple fuzzy match
      let budgetId = budgets?.[0]?.id || null;
      // 1) rules by category
      const ruleByCat = rules.find(r => r.matchType === "category" && r.matchValue?.toLowerCase() === (t.category || "").toLowerCase());
      if (ruleByCat?.budgetId) budgetId = ruleByCat.budgetId;
      // 2) rules by merchant
      const ruleByMerchant = rules.find(r => r.matchType === "merchant" && t.name && String(t.name).toLowerCase().includes(String(r.matchValue).toLowerCase()));
      if (ruleByMerchant?.budgetId) budgetId = ruleByMerchant.budgetId;
      // 3) fallback fuzzy match by budget name
      if (!ruleByCat && !ruleByMerchant) {
        for (const b of budgets) {
          if (!t.name) continue;
          const name = t.name.toLowerCase();
          if (name.includes(String(b.name).toLowerCase())) { budgetId = b.id; break; }
        }
      }

      await db
        .insert(Expenses)
        .values({
          name: t.name || "Imported",
          amount: amt,
          budgetId,
          createdAt: new Date(t.date).toISOString().slice(0, 10),
          sourceTxnId: t.transactionId,
        })
        .returning({ id: Expenses.id });
      created++;
    }

    return new Response(JSON.stringify({ created }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("/api/transactions/map-to-app error:", err);
    return new Response(JSON.stringify({ error: "Failed to map transactions" }), { status: 500 });
  }
}


