import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { BankTransactions } from "@/utils/schema";
import { and, eq, gte, lte, like, lt, desc } from "drizzle-orm";

export async function GET(req) {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;

    const { searchParams } = new URL(req.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const q = searchParams.get("q");
    const accountId = searchParams.get("accountId");
    const limit = Math.min(Number(searchParams.get("limit") || 50), 200);
    const cursor = searchParams.get("cursor"); // ISO date or txn id marker

    const filters = [eq(BankTransactions.userId, email || userId)];
    if (from) filters.push(gte(BankTransactions.date, new Date(from)));
    if (to) filters.push(lte(BankTransactions.date, new Date(to)));
    if (accountId) filters.push(eq(BankTransactions.accountId, accountId));
    if (q) filters.push(like(BankTransactions.name, `%${q}%`));

    if (cursor) {
      // simple cursor: return records with date < cursor
      const cursorDate = new Date(cursor);
      if (!isNaN(cursorDate.getTime())) {
        filters.push(lt(BankTransactions.date, cursorDate));
      }
    }

    const rows = await db
      .select({
        transactionId: BankTransactions.transactionId,
        name: BankTransactions.name,
        category: BankTransactions.category,
        date: BankTransactions.date,
        amount: BankTransactions.amount,
        accountId: BankTransactions.accountId,
      })
      .from(BankTransactions)
      .where(and(...filters))
      .orderBy(desc(BankTransactions.date))
      .limit(limit + 1);

    const hasMore = rows.length > limit;
    const data = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? new Date(data[data.length - 1].date).toISOString() : null;
    return new Response(JSON.stringify({ data, nextCursor }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("GET /api/transactions error:", err);
    return new Response(JSON.stringify({ error: "Failed to load transactions" }), { status: 500 });
  }
}


