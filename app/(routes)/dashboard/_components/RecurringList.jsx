"use client";
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function RecurringList() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/transactions/recurring", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRows(Array.isArray(data?.data) ? data.data : []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const mark = async (id, patch) => {
    const res = await fetch("/api/transactions/recurring", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...patch }) });
    if (res.status === 204) { toast("Updated"); load(); } else { toast("Update failed"); }
  };

  return (
    <div className="p-5 border rounded-2xl mt-4 bg-card text-card-foreground">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold">Recurring/subscriptions</h3>
        <Button className="rounded-full" variant="outline" onClick={async () => { const r = await fetch("/api/transactions/recurring", { method: "POST" }); r.ok ? (toast("Scanned"), load()) : toast("Scan failed"); }}>Scan</Button>
      </div>
      <div className="grid grid-cols-5 rounded-t-lg p-2 text-sm font-medium bg-secondary text-secondary-foreground">
        <div>Merchant</div>
        <div>Period</div>
        <div>Avg Amount</div>
        <div>Last Seen</div>
        <div>Actions</div>
      </div>
      {loading ? (
        <div className="h-[120px] bg-slate-100 animate-pulse" />
      ) : rows.length ? (
        rows.map((r) => (
          <div key={r.id} className="grid grid-cols-5 p-2 border-b text-sm">
            <div>{r.merchant}</div>
            <div>{r.period}</div>
            <div>${Number(r.amountAvg).toFixed(2)}</div>
            <div>{new Date(r.lastSeen).toLocaleDateString()}</div>
            <div className="flex gap-2">
              <Button className="rounded-full" size="sm" onClick={() => mark(r.id, { confirmed: true, ignored: false })}>Confirm</Button>
              <Button className="rounded-full" size="sm" variant="outline" onClick={() => mark(r.id, { ignored: true })}>Ignore</Button>
            </div>
          </div>
        ))
      ) : (
        <div className="p-3 text-sm text-slate-500">No recurring transactions detected yet.</div>
      )}
    </div>
  );
}


