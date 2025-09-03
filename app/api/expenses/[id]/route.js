import { currentUser } from "@clerk/nextjs";
import { db } from "@/utils/dbConfig";
import { Expenses, Budgets } from "@/utils/schema";
import { and, eq } from "drizzle-orm";

export async function DELETE(_req, { params }) {
  try {
    const user = await currentUser();
    const email = user?.primaryEmailAddress?.emailAddress;
    if (!email) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const id = Number(params.id);
    if (!id) return new Response(JSON.stringify({ error: "Invalid expense id" }), { status: 400 });

    const deleted = await db.delete(Expenses).where(eq(Expenses.id, id)).returning({ id: Expenses.id });
    if (!deleted?.length) return new Response(JSON.stringify({ error: "Not found" }), { status: 404 });

    return new Response(null, { status: 204 });
  } catch (err) {
    console.error("DELETE /api/expenses/:id error:", err);
    return new Response(JSON.stringify({ error: "Failed to delete expense" }), { status: 500 });
  }
}


