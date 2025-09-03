// utils/getFinancialAdvice.js
export default async function getFinancialAdvice({ totalBudget, totalIncome, totalSpend }) {
  try {
    const res = await fetch("/api/ai-advice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ totalBudget, totalIncome, totalSpend }),
    });

    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      const msg = payload?.error || `AI route failed with status ${res.status}`;
      throw new Error(msg);
    }

    const data = await res.json();
    return data?.advice || "";
  } catch (err) {
    console.error("getFinancialAdvice error:", err);
    return "";
  }
}
