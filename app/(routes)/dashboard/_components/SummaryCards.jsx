"use client";
import React, { useEffect, useState } from "react";
import formatNumber from "@/utils";

export default function SummaryCards({ summary }) {
  const { totalBudget = 0, totalSpent = 0 } = summary || {};
  const [monthIncome, setMonthIncome] = useState(0);
  const [monthSpend, setMonthSpend] = useState(0);

  useEffect(() => {
    const loadMonthly = async () => {
      try {
        const res = await fetch("/api/summary/monthly", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setMonthIncome(Number(data?.income || 0));
          setMonthSpend(Number(data?.spend || 0));
        }
      } catch (_) {
        // no-op; keep defaults
      }
    };
    loadMonthly();
  }, []);
  const remaining = Math.max(totalBudget - totalSpent, 0);

  const Card = ({ title, value }) => (
    <div className="p-5 border rounded-2xl flex items-center justify-between bg-card text-card-foreground shadow-sm">
      <div>
        <h2 className="text-sm text-muted-foreground">{title}</h2>
        <h2 className="font-bold text-2xl">${formatNumber(value)}</h2>
      </div>
    </div>
  );

  return (
    <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-5">
      <Card title="Total Budget" value={totalBudget} />
      <Card title="MTD Spend" value={monthSpend} />
      <Card title="MTD Income" value={monthIncome} />
    </div>
  );
}


