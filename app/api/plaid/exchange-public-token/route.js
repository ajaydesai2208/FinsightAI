import { auth, clerkClient } from "@clerk/nextjs/server";
import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";
import { db } from "@/utils/dbConfig";
import { BankAccounts, PlaidItems } from "@/utils/schema";
import { encryptSecret } from "@/utils/plaidCrypto";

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
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress;

    const { public_token, institution_name } = await req.json();
    if (!public_token) return new Response(JSON.stringify({ error: "Missing public_token" }), { status: 400 });

    const client = plaidClient();
    const exchange = await client.itemPublicTokenExchange({ public_token });
    const access_token = exchange.data.access_token;
    const item_id = exchange.data.item_id;

    // fetch accounts
    const accountsResp = await client.accountsGet({ access_token });
    const accounts = accountsResp.data.accounts || [];

    const insertedItem = await db
      .insert(PlaidItems)
      .values({
        userId: email || userId,
        itemId: item_id,
        institutionName: institution_name || null,
        accessTokenEncrypted: encryptSecret(access_token),
      })
      .returning({ id: PlaidItems.id });

    // upsert accounts
    for (const acct of accounts) {
      await db
        .insert(BankAccounts)
        .values({
          userId: email || userId,
          itemId: item_id,
          accountId: acct.account_id,
          name: acct.name || acct.official_name || null,
          mask: acct.mask || null,
          type: acct.type || null,
          subtype: acct.subtype || null,
        })
        .onConflictDoNothing();
    }

    return new Response(JSON.stringify({ itemId: insertedItem?.[0]?.id || null }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("/api/plaid/exchange-public-token error:", err);
    return new Response(JSON.stringify({ error: "Failed to exchange token" }), { status: 500 });
  }
}


