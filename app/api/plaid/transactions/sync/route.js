import { auth, clerkClient } from "@clerk/nextjs/server";
import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";
import { db } from "@/utils/dbConfig";
import { BankTransactions, PlaidItems } from "@/utils/schema";
import { decryptSecret } from "@/utils/plaidCrypto";
import { eq } from "drizzle-orm";

function plaidClient() {
  const config = new Configuration({
    basePath: PlaidEnvironments[process.env.PLAID_ENV || "sandbox"],
    baseOptions: {
      headers: {
        "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID || "",
        "PLAID-SECRET": process.env.PLAID_SECRET || "",
      },
    },
  });
  return new PlaidApi(config);
}

export async function POST() {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    let email = null;
    try {
      const user = await clerkClient.users.getUser(userId);
      email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress || null;
    } catch (e) {
      // proceed without email fallback
      email = null;
    }

    const items = await db.select().from(PlaidItems).where(eq(PlaidItems.userId, email || userId));
    if (!items?.length) return new Response(JSON.stringify({ error: "No linked items" }), { status: 404 });

    const client = plaidClient();
    const now = new Date();
    const start = new Date(now);
    start.setMonth(start.getMonth() - 3); // last 90 days

    let upserted = 0;
    const failures = [];
    for (const item of items) {
      try {
        const access_token = decryptSecret(item.accessTokenEncrypted);
        const resp = await client.transactionsGet({
          access_token,
          start_date: start.toISOString().slice(0, 10),
          end_date: now.toISOString().slice(0, 10),
          options: { count: 250, offset: 0 },
        });
        const txns = resp.data.transactions || [];

        for (const t of txns) {
          try {
            const parsedDate = new Date(t.date);
            await db
              .insert(BankTransactions)
              .values({
                userId: email || userId,
                accountId: t.account_id,
                transactionId: t.transaction_id,
                name: t.merchant_name || t.name || "",
                category: (t.category && t.category[0]) || null,
                date: isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
                amount: Number(t.amount ?? 0),
                pending: Boolean(t.pending),
              })
              .onConflictDoNothing();
            upserted++;
          } catch (e) {
            console.error("insert txn failed", e);
            failures.push({ transactionId: t?.transaction_id, reason: String(e?.message || e) });
          }
        }
      } catch (e) {
        console.error("item sync failed", e);
        failures.push({ itemId: item?.itemId, reason: String(e?.message || e) });
      }
    }

    return new Response(JSON.stringify({ upserted, failures }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("/api/plaid/transactions/sync error:", err);
    return new Response(JSON.stringify({ error: "Failed to sync transactions" }), { status: 500 });
  }
}


