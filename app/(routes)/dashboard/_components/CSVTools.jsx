"use client";
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function CSVTools() {
  const [loading, setLoading] = useState(false);

  const onExport = async () => {
    const res = await fetch("/api/transactions/export");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "transactions.csv"; a.click(); URL.revokeObjectURL(url);
  };

  const onImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      const text = await file.text();
      const res = await fetch("/api/transactions/import", { method: "POST", headers: { "Content-Type": "text/plain" }, body: text });
      if (res.ok) {
        const data = await res.json();
        toast(`Imported ${data.inserted} rows`);
      } else {
        const payload = await res.json().catch(()=>({}));
        toast(payload?.error || "Import failed");
      }
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="p-5 border rounded-2xl mt-4 flex gap-3 items-center bg-card text-card-foreground">
      <h3 className="font-semibold">CSV</h3>
      <Button className="rounded-full" variant="outline" onClick={onExport}>Export</Button>
      <label className="rounded-full border px-3 py-2 cursor-pointer text-sm">{loading ? "Importing..." : "Import"}<input type="file" accept=".csv,text/csv" className="hidden" onChange={onImport} /></label>
    </div>
  );
}


