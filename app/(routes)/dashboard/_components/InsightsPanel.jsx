"use client";
import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

export default function InsightsPanel() {
  const [advice, setAdvice] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      try {
        const [budgetsRes, monthlyRes] = await Promise.all([
          fetch("/api/summary/budgets", { cache: "no-store" }).catch(() => null),
          fetch("/api/summary/monthly", { cache: "no-store" }).catch(() => null),
        ]);
        const budgets = (await budgetsRes?.json()) || { totals: { totalBudget: 0, totalSpent: 0 } };
        const monthly = (await monthlyRes?.json()) || { income: 0, spend: 0 };

        const totalBudget = Number(budgets?.totals?.totalBudget || 0);
        const totalSpend = Number(budgets?.totals?.totalSpent || 0);
        const totalIncome = Number(monthly?.income || 0);

        const aiRes = await fetch("/api/ai-advice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ totalBudget, totalIncome, totalSpend }),
        });
        if (aiRes.ok) {
          const data = await aiRes.json();
          setAdvice(data?.advice || "");
        }
      } catch (_) {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    run();
  }, []);

  return (
    <div className="p-7 border mt-4 rounded-2xl bg-card text-card-foreground">
      <div className="flex items-center gap-3 mb-2">
        <Sparkles className="rounded-full text-white w-10 h-10 p-2 bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500" />
        <h3 className="text-md font-medium">AI Insights</h3>
      </div>
      <p className="text-sm text-muted-foreground">
        {loading ? "Analyzing your budgets and transactions..." : advice || "No insights available yet."}
      </p>
    </div>
  );
}


