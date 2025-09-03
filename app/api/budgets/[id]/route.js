import { auth } from "@clerk/nextjs/server";
import { db } from "@/utils/dbConfig";
import { Budgets, Expenses } from "@/utils/schema";
import { eq } from "drizzle-orm";

export async function DELETE(_req, { params }) {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const id = Number(params.id);
    if (!id) return new Response(JSON.stringify({ error: "Invalid budget id" }), { status: 400 });

    await db.delete(Expenses).where(eq(Expenses.budgetId, id));
    const deleted = await db.delete(Budgets).where(eq(Budgets.id, id)).returning({ id: Budgets.id });
    if (!deleted?.length) return new Response(JSON.stringify({ error: "Not found" }), { status: 404 });
    return new Response(null, { status: 204 });
  } catch (err) {
    console.error("DELETE /api/budgets/:id error:", err);
    return new Response(JSON.stringify({ error: "Failed to delete budget" }), { status: 500 });
  }
}

export async function PUT(req, { params }) {
  try {
    const { userId } = auth();
    if (!userId) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const id = Number(params.id);
    if (!id) return new Response(JSON.stringify({ error: "Invalid budget id" }), { status: 400 });

    const body = await req.json().catch(() => ({}));
    const { name, amount, icon } = body || {};
    if (!name || amount == null) {
      return new Response(JSON.stringify({ error: "Missing name or amount" }), { status: 400 });
    }

    const updated = await db
      .update(Budgets)
      .set({ name: String(name), amount: String(amount), icon: icon ? String(icon) : null })
      .where(eq(Budgets.id, id))
      .returning({ id: Budgets.id });

    if (!updated?.length) return new Response(JSON.stringify({ error: "Not found" }), { status: 404 });
    return new Response(JSON.stringify({ id: updated[0].id }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    console.error("PUT /api/budgets/:id error:", err);
    return new Response(JSON.stringify({ error: "Failed to update budget" }), { status: 500 });
  }
}


