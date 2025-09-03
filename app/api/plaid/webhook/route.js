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

export async function POST(req) {
  try {
    const payload = await req.json().catch(() => ({}));
    const itemId = payload?.item_id || payload?.item?.item_id;

    const client = plaidClient();

    const items = itemId
      ? await db.select().from(PlaidItems).where(eq(PlaidItems.itemId, itemId))
      : await db.select().from(PlaidItems);

    const now = new Date();
    const start = new Date(now);
    start.setMonth(start.getMonth() - 3);

    let upserted = 0;
    for (const item of items) {
      const access_token = decryptSecret(item.accessTokenEncrypted);
      const resp = await client.transactionsGet({
        access_token,
        start_date: start.toISOString().slice(0, 10),
        end_date: now.toISOString().slice(0, 10),
        options: { count: 250, offset: 0 },
      });
      const txns = resp.data.transactions || [];
      for (const t of txns) {
        await db
          .insert(BankTransactions)
          .values({
            userId: item.userId,
            accountId: t.account_id,
            transactionId: t.transaction_id,
            name: t.merchant_name || t.name || "",
            category: (t.category && t.category[0]) || null,
            date: new Date(t.date),
            amount: Number(t.amount),
            pending: Boolean(t.pending),
          })
          .onConflictDoNothing();
        upserted++;
      }
    }
    return new Response(JSON.stringify({ ok: true, upserted }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("plaid webhook error:", err);
    return new Response(JSON.stringify({ error: "webhook failed" }), { status: 500 });
  }
}


