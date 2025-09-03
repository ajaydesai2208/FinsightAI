import { auth } from "@clerk/nextjs/server";
import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";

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

    const client = plaidClient();
    const resp = await client.linkTokenCreate({
      user: { client_user_id: userId },
      client_name: "FinsightAI",
      language: "en",
      country_codes: (process.env.PLAID_COUNTRY_CODES || "US").split(","),
      products: (process.env.PLAID_PRODUCTS || "transactions").split(","),
    });
    return new Response(JSON.stringify({ link_token: resp.data.link_token }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("/api/plaid/create-link-token error:", err);
    return new Response(JSON.stringify({ error: "Failed to create link token" }), { status: 500 });
  }
}


