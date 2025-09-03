// app/api/ai-advice/route.js
import OpenAI from "openai";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { BankTransactions, Budgets, Expenses, Incomes } from "@/utils/schema";
import { and, desc, eq, gte, lte } from "drizzle-orm";

export async function POST(req) {
  try {
    const { totalBudget, totalIncome, totalSpend } = await req.json();

    if (!process.env.OPENAI_API_KEY) {
      return new Response(JSON.stringify({ error: "Missing OPENAI_API_KEY" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    // Enrich advice with server-side summaries when user is authed
    const { userId } = auth();
    let summaryText = "";
    if (userId) {
      const user = await clerkClient.users.getUser(userId);
      const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const budgets = await db.select().from(Budgets).where(eq(Budgets.createdBy, email || userId));
      const incomes = await db.select().from(Incomes).where(eq(Incomes.createdBy, email || userId));
      const expenses = await db
        .select({ amount: Expenses.amount, name: Expenses.name })
        .from(Expenses)
        .orderBy(desc(Expenses.id));
      const bank = await db
        .select({ name: BankTransactions.name, amount: BankTransactions.amount, category: BankTransactions.category, date: BankTransactions.date })
        .from(BankTransactions)
        .where(and(eq(BankTransactions.userId, email || userId), gte(BankTransactions.date, start), lte(BankTransactions.date, end)));

      const monthIncome = bank.filter(t => Number(t.amount) < 0).reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
      const monthSpend = bank.filter(t => Number(t.amount) > 0).reduce((s, t) => s + Number(t.amount), 0);
      const topSpendCats = Object.entries(
        bank.reduce((acc, t) => {
          if (Number(t.amount) > 0) acc[t.category || "Other"] = (acc[t.category || "Other"] || 0) + Number(t.amount);
          return acc;
        }, {})
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([c, v]) => `${c}: $${v.toFixed(0)}`)
        .join(", ");

      summaryText = `\nCurrent month imported income: $${monthIncome.toFixed(0)}; spend: $${monthSpend.toFixed(0)}; top spend categories: ${topSpendCats || "n/a"}. Budgets count: ${budgets.length}; income streams: ${incomes.length}.`;
    }

    const userPrompt = `
Based on the following financial data:
- Total Budget: ${totalBudget} USD
- Expenses: ${totalSpend} USD
- Incomes: ${totalIncome} USD
${summaryText}
Provide detailed financial advice in 2 sentences to help the user manage their finances more effectively.
    `.trim();

    const chat = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: userPrompt }],
    });

    const advice = chat.choices?.[0]?.message?.content ?? "";

    return new Response(JSON.stringify({ advice }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("AI advice error:", err);
    return new Response(JSON.stringify({ error: "AI request failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
