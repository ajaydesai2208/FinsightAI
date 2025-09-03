"use client";
import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function QABox() {
  const [q, setQ] = useState("");
  const [a, setA] = useState("");
  const [loading, setLoading] = useState(false);

  const ask = async () => {
    if (!q) return;
    setLoading(true);
    setA("");
    try {
      const res = await fetch("/api/ai-qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      if (res.ok) {
        const data = await res.json();
        setA(data?.answer || "");
      } else {
        const payload = await res.json().catch(() => ({}));
        toast(payload?.error || "Could not get answer");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 border rounded-2xl mt-4 bg-card text-card-foreground">
      <h3 className="font-semibold mb-3">Ask a question</h3>
      <div className="flex gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g., How much did I spend on groceries last month?" />
        <Button className="rounded-full" disabled={loading || !q} onClick={ask}>{loading ? "Asking..." : "Ask"}</Button>
      </div>
      {a && <p className="text-sm text-muted-foreground mt-3">{a}</p>}
    </div>
  );
}


