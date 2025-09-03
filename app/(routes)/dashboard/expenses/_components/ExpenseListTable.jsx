"use client";
// moved to API route
import React from "react";
import { toast } from "sonner";

function ExpenseListTable({ expensesList, refreshData }) {
  const deleteExpense = async (expense) => {
    const res = await fetch(`/api/expenses/${expense.id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Expense Deleted!");
      refreshData();
    } else {
      const payload = await res.json().catch(() => ({}));
      toast(payload?.error || "Failed to delete expense");
    }
  };
  return (
    <div className="mt-3 bg-card text-card-foreground border rounded-2xl overflow-hidden">
      <h2 className="font-bold text-lg">Latest Expenses</h2>
      <div className="grid grid-cols-4 bg-secondary text-secondary-foreground p-2 mt-3 border-b">
        <h2 className="font-bold">Name</h2>
        <h2 className="font-bold">Amount</h2>
        <h2 className="font-bold">Date</h2>
        <h2 className="font-bold">Action</h2>
      </div>
      {expensesList.map((expenses, index) => (
        <div key={expenses.id || index} className="grid grid-cols-4 bg-card p-2 border-b last:border-b-0">
          <h2>{expenses.name}</h2>
          <h2>{expenses.amount}</h2>
          <h2>{new Date(expenses.createdAt).toLocaleDateString()}</h2>
          <h2
            onClick={() => deleteExpense(expenses)}
            className="text-red-500 cursor-pointer"
          >
            Delete
          </h2>
          {/* <h2>
            <Trash
              className="text-red-500 cursor-pointer"
              onClick={() => deleteExpense(expenses)}
            />
          </h2> */}
        </div>
      ))}
    </div>
  );
}

export default ExpenseListTable;
