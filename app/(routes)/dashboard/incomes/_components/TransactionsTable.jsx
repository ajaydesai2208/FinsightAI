"use client";
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function TransactionsTable() {
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mapping, setMapping] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);

  const load = async (cursor) => {
    const url = new URL("/api/transactions", window.location.origin);
    url.searchParams.set("limit", "50");
    if (cursor) url.searchParams.set("cursor", cursor);
    const res = await fetch(url.toString(), { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTxns((prev) => (cursor ? [...prev, ...(Array.isArray(data?.data) ? data.data : [])] : (Array.isArray(data?.data) ? data.data : [])));
      setNextCursor(data?.nextCursor || null);
    }
  };

  const syncNow = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/plaid/transactions/sync", { method: "POST" });
      if (res.ok) {
        await load();
        toast("Transactions synced");
      } else {
        const payload = await res.json().catch(() => ({}));
        toast(payload?.error || "Sync failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const mapToApp = async () => {
    setMapping(true);
    try {
      const res = await fetch("/api/transactions/map-to-app", { method: "POST" });
      if (res.ok) {
        toast("Imported to expenses");
      } else {
        const payload = await res.json().catch(() => ({}));
        toast(payload?.error || "Import failed");
      }
    } finally {
      setMapping(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="mt-6 bg-card text-card-foreground border rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-lg">Bank Transactions</h3>
        <div className="flex gap-2">
          <Button className="rounded-full" disabled={loading} onClick={syncNow}>
            {loading ? "Syncing..." : "Sync now"}
          </Button>
          <Button className="rounded-full" variant="outline" disabled={mapping} onClick={mapToApp}>
            {mapping ? "Importing..." : "Import to expenses"}
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-4 p-2 bg-secondary text-secondary-foreground border-b">
        <div className="font-semibold">Date</div>
        <div className="font-semibold">Name</div>
        <div className="font-semibold">Category</div>
        <div className="font-semibold text-right">Amount</div>
      </div>
      {txns.map((t, idx) => (
        <div key={t.transactionId || idx} className="grid grid-cols-4 p-2 border-b last:border-b-0 bg-card text-card-foreground">
          <div>{new Date(t.date).toLocaleDateString()}</div>
          <div>{t.name}</div>
          <div>{t.category || "-"}</div>
          <div className="text-right">${Number(t.amount).toFixed(2)}</div>
        </div>
      ))}
      {txns.length === 0 && (
        <div className="p-4 text-sm text-slate-500">No transactions yet.</div>
      )}
      {nextCursor && (
        <div className="p-3">
          <Button className="rounded-full" variant="outline" onClick={() => load(nextCursor)}>Load more</Button>
        </div>
      )}
    </div>
  );
}


