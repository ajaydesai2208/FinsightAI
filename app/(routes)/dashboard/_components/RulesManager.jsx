"use client";
import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function RulesManager({ budgets }) {
  const [rules, setRules] = useState([]);
  const [form, setForm] = useState({ matchType: "merchant", matchValue: "", budgetId: budgets?.[0]?.id || "" });

  const load = async () => {
    const res = await fetch("/api/import-rules", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setRules(Array.isArray(data?.data) ? data.data : []);
    }
  };
  useEffect(() => { load(); }, []);

  const addRule = async () => {
    if (!form.matchValue || !form.budgetId) return;
    const res = await fetch("/api/import-rules", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) { toast("Rule added"); setForm({ ...form, matchValue: "" }); load(); } else { toast("Add failed"); }
  };
  const del = async (id) => {
    const res = await fetch(`/api/import-rules?id=${id}`, { method: "DELETE" });
    res.status === 204 ? (toast("Deleted"), load()) : toast("Delete failed");
  };

  return (
    <div className="p-5 border rounded-2xl mt-4 bg-card text-card-foreground">
      <h3 className="font-semibold mb-2">Import rules</h3>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-3">
        <select className="border rounded px-3 py-2 bg-card text-card-foreground" value={form.matchType} onChange={(e)=> setForm({ ...form, matchType: e.target.value })}>
          <option value="merchant">Merchant contains</option>
          <option value="category">Category equals</option>
        </select>
        <Input placeholder="e.g., spotify" value={form.matchValue} onChange={(e)=> setForm({ ...form, matchValue: e.target.value })} />
        <select className="border rounded px-3 py-2 bg-card text-card-foreground" value={form.budgetId} onChange={(e)=> setForm({ ...form, budgetId: e.target.value })}>
          {budgets?.map((b)=> <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <Button className="rounded-full" onClick={addRule}>Add rule</Button>
      </div>
      <div className="grid grid-cols-4 rounded-t-lg p-2 text-sm font-medium bg-secondary text-secondary-foreground border">
        <div>Type</div>
        <div>Value</div>
        <div>Budget</div>
        <div>Action</div>
      </div>
      {rules.map((r)=> (
        <div key={r.id} className="grid grid-cols-4 p-2 border-b text-sm bg-card text-card-foreground">
          <div>{r.matchType}</div>
          <div>{r.matchValue}</div>
          <div>{(budgets.find(b=> b.id===r.budgetId)||{}).name || r.budgetId}</div>
          <div><Button size="sm" variant="outline" className="rounded-full" onClick={()=> del(r.id)}>Delete</Button></div>
        </div>
      ))}
      {!rules.length && <div className="p-3 text-sm text-muted-foreground">No rules yet.</div>}
    </div>
  );
}


