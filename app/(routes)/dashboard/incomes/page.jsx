import React from "react";
import IncomeList from "./_components/IncomeList";
import LinkBankButton from "./_components/LinkBankButton";
import TransactionsTable from "./_components/TransactionsTable";

export default function Income() {
  return (
    <div className="p-10">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-3xl">My Income Streams</h2>
        <LinkBankButton />
      </div>
      <IncomeList />
      <TransactionsTable />
    </div>
  );
}
