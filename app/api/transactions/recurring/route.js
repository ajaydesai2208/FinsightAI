import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { BankTransactions, Recurring } from "@/utils/schema";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";

function monthDiff(a, b) {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}

function detectRecurring(transactions) {
  const byMerchant = new Map();
  transactions.forEach((t) => {
    const key = (t.merchant_name || t.name || "").toLowerCase();
    if (!key) return;
    const arr = byMerchant.get(key) || [];
    arr.push(t);
    byMerchant.set(key, arr);
  });

  const results = [];
  byMerchant.forEach((arr, merchant) => {
    if (arr.length < 3) return;
    arr.sort((a, b) => new Date(a.date) - new Date(b.date));
    // simple monthly detection: at least 3 occurrences ~30 days apart
    let monthlyCount = 1;
    for (let i = 1; i < arr.length; i++) {
      const d1 = new Date(arr[i - 1].date);
      const d2 = new Date(arr[i].date);
      const diff = Math.abs((d2 - d1) / (1000 * 60 * 60 * 24));
      if (Math.abs(diff - 30) <= 5) monthlyCount++;
    }
    if (monthlyCount >= 3) {
      const avg = arr.reduce((s, t) => s + Math.abs(Number(t.amount || 0)), 0) / arr.length;
      results.push({ merchant, period: "monthly", amountAvg: avg, count: arr.length, lastSeen: new Date(arr[arr.length - 1].date) });
      return;
    }
    // weekly detection: ~7 days apart 4+ times
    let weeklyCount = 1;
    for (let i = 1; i < arr.length; i++) {
      const d1 = new Date(arr[i - 1].date);
      const d2 = new Date(arr[i].date);
      const diff = Math.abs((d2 - d1) / (1000 * 60 * 60 * 24));
      if (Math.abs(diff - 7) <= 2) weeklyCount++;
    }
    if (weeklyCount >= 4) {
      const avg = arr.reduce((s, t) => s + Math.abs(Number(t.amount || 0)), 0) / arr.length;
      results.push({ merchant, period: "weekly", amountAvg: avg, count: arr.length, lastSeen: new Date(arr[arr.length - 1].date) });
    }
  });
  return results;
}

export async function POST() {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;

    const now = new Date();
    const start = new Date(now);
    start.setMonth(start.getMonth() - 12);
    const txns = await db.select().from(BankTransactions).where(and(eq(BankTransactions.userId, email || userId), gte(BankTransactions.date, start), lte(BankTransactions.date, now))).orderBy(asc(BankTransactions.date));

    const detected = detectRecurring(txns);
    for (const r of detected) {
      await db.insert(Recurring).values({ userId: email || userId, merchant: r.merchant, amountAvg: r.amountAvg, period: r.period, count: r.count, lastSeen: r.lastSeen }).onConflictDoNothing();
    }

    return new Response(JSON.stringify({ inserted: detected.length }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("recurring detect error:", err);
    return new Response(JSON.stringify({ error: "Failed to detect recurring" }), { status: 500 });
  }
}

export async function GET() {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;
    const rows = await db.select().from(Recurring).where(eq(Recurring.userId, email || userId)).orderBy(desc(Recurring.lastSeen));
    return new Response(JSON.stringify({ data: rows }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("recurring list error:", err);
    return new Response(JSON.stringify({ error: "Failed to list recurring" }), { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const { id, confirmed, ignored } = await req.json().catch(() => ({}));
    if (!id) return new Response(JSON.stringify({ error: "Missing id" }), { status: 400 });
    await db.update(Recurring).set({ confirmed: !!confirmed, ignored: !!ignored }).where(eq(Recurring.id, Number(id)));
    return new Response(null, { status: 204 });
  } catch (err) {
    console.error("recurring update error:", err);
    return new Response(JSON.stringify({ error: "Failed to update recurring" }), { status: 500 });
  }
}


