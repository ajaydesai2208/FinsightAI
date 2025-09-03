import OpenAI from "openai";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { Budgets, Expenses, Incomes, BankTransactions } from "@/utils/schema";
import { and, desc, eq, gte, lte, getTableColumns, sql } from "drizzle-orm";

export async function POST(req) {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { question } = body || {};
    if (!question || typeof question !== "string") {
      return new Response(JSON.stringify({ error: "Missing question" }), { status: 400 });
    }

    if (!process.env.OPENAI_API_KEY) {
      return new Response(JSON.stringify({ error: "Missing OPENAI_API_KEY" }), { status: 500 });
    }

    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress || "";

    // Prepare lightweight context
    const budgets = await db
      .select({
        ...getTableColumns(Budgets),
        totalSpend: sql`COALESCE(SUM(${Expenses.amount}),0)`.mapWith(Number),
      })
      .from(Budgets)
      .leftJoin(Expenses, eq(Budgets.id, Expenses.budgetId))
      .where(eq(Budgets.createdBy, email))
      .groupBy(Budgets.id)
      .orderBy(desc(Budgets.id));

    const incomes = await db
      .select({ ...getTableColumns(Incomes) })
      .from(Incomes)
      .where(eq(Incomes.createdBy, email));

    const now = new Date();
    const start = new Date(now);
    start.setMonth(start.getMonth() - 3);
    const txns = await db
      .select({ name: BankTransactions.name, amount: BankTransactions.amount, category: BankTransactions.category, date: BankTransactions.date })
      .from(BankTransactions)
      .where(and(eq(BankTransactions.userId, email), gte(BankTransactions.date, start), lte(BankTransactions.date, now)))
      .orderBy(desc(BankTransactions.date));

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const prompt = `You are a concise personal finance assistant. Use the provided JSON context to answer the user's question. 
Answer with brief, clear sentences and include amounts with currency $ when relevant.

Context JSON:
{
  "budgets": ${JSON.stringify(budgets).slice(0, 5000)},
  "incomes": ${JSON.stringify(incomes).slice(0, 5000)},
  "transactions_last_90d": ${JSON.stringify(txns).slice(0, 5000)}
}

User question: ${question}`.slice(0, 14000);

    const chat = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    });

    const answer = chat.choices?.[0]?.message?.content || "";
    return new Response(JSON.stringify({ answer }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("AI Q&A error:", err);
    return new Response(JSON.stringify({ error: "AI Q&A failed" }), { status: 500 });
  }
}


