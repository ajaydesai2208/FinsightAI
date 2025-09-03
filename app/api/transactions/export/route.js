import { auth, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { BankTransactions } from "@/utils/schema";
import { eq, asc } from "drizzle-orm";

export async function GET() {
  try {
    const { userId } = auth();
    if (!userId) return new Response("Unauthorized", { status: 401 });
    const user = await clerkClient.users.getUser(userId);
    const email = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId)?.emailAddress || "";

    const rows = await db
      .select({ date: BankTransactions.date, name: BankTransactions.name, amount: BankTransactions.amount, category: BankTransactions.category })
      .from(BankTransactions)
      .where(eq(BankTransactions.userId, email || userId))
      .orderBy(asc(BankTransactions.date));

    const header = "date,name,amount,category\n";
    const body = rows
      .map((r) => {
        const safe = (v) => (v == null ? "" : String(v).replaceAll('"', '""'));
        return `${new Date(r.date).toISOString().slice(0, 10)},"${safe(r.name)}",${Number(r.amount)},"${safe(r.category)}"`;
      })
      .join("\n");
    const csv = header + body + (body ? "\n" : "");

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="transactions.csv"',
      },
    });
  } catch (err) {
    console.error("export csv error:", err);
    return new Response("Failed to export", { status: 500 });
  }
}


