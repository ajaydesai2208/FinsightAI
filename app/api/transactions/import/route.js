import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { BankTransactions } from "@/utils/schema";

function parseCSV(text) {
  const [headerLine, ...lines] = text.split(/\r?\n/).filter(Boolean);
  const headers = headerLine.split(",").map((h) => h.trim());
  const get = (obj, key) => obj[headers.indexOf(key)] ?? "";
  return lines.map((line) => {
    // naive CSV split; fine for simple demo
    const cols = line.match(/(")([^"]|"")*("),?|[^,]+|,/g)?.map((s) => s.replace(/^,|,$/g, "").replace(/^"|"$/g, "").replace(/""/g, '"')) || line.split(",");
    return {
      date: get(cols, "date"),
      name: get(cols, "name"),
      amount: Number(get(cols, "amount") || 0),
      category: get(cols, "category") || null,
    };
  });
}

export async function POST(req) {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress || "";

    const text = await req.text();
    if (!text) return new Response(JSON.stringify({ error: "Missing file content" }), { status: 400 });
    const rows = parseCSV(text);

    let inserted = 0;
    for (const r of rows) {
      if (!r.date || !r.name) continue;
      await db
        .insert(BankTransactions)
        .values({ userId: email || userId, accountId: "csv", transactionId: `${r.date}-${r.name}-${r.amount}`.slice(0, 128), name: r.name, category: r.category, date: new Date(r.date), amount: Number(r.amount), pending: false, source: "csv" })
        .onConflictDoNothing();
      inserted++;
    }
    return new Response(JSON.stringify({ inserted }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("import csv error:", err);
    return new Response(JSON.stringify({ error: "Failed to import" }), { status: 500 });
  }
}


