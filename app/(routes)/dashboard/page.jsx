import React from "react";
import CardInfo from "./_components/CardInfo";
import BudgetItem from "./budgets/_components/BudgetItem";
import ExpenseListTable from "./expenses/_components/ExpenseListTable";
import { auth, clerkClient } from "@clerk/nextjs/server";
import SummaryCards from "./_components/SummaryCards";
import InsightsPanel from "./_components/InsightsPanel";
import QABox from "./_components/QABox";
import dynamic from "next/dynamic";
const RecurringList = dynamic(() => import("./_components/RecurringList"), { ssr: false, loading: () => <div className="h-[140px] w-full bg-secondary rounded-lg animate-pulse" /> });
const RulesManager = dynamic(() => import("./_components/RulesManager"), { ssr: false, loading: () => <div className="h-[120px] w-full bg-secondary rounded-lg animate-pulse" /> });
const CSVTools = dynamic(() => import("./_components/CSVTools"), { ssr: false, loading: () => <div className="h-[64px] w-full bg-secondary rounded-lg animate-pulse" /> });
import { db } from "@/utils/dbConfig";
import { Budgets, Expenses, Incomes } from "@/utils/schema";
import { desc, eq, getTableColumns, sql } from "drizzle-orm";

const BarChartDashboard = dynamic(() => import("./_components/BarChartDashboard"), { ssr: false, loading: () => <div className="h-[300px] w-full bg-slate-200 rounded-lg animate-pulse" /> });

async function fetchData() {
  const { userId } = auth();
  let userName = "";
  let createdBy = "";
  if (userId) {
    const user = await clerkClient.users.getUser(userId);
    userName = user?.fullName || "";
    const emailObj = user?.emailAddresses?.find(e => e.id === user?.primaryEmailAddressId);
    createdBy = emailObj?.emailAddress || "";
  }

  const budgetList = createdBy ? await db
    .select({
      ...getTableColumns(Budgets),
      totalSpend: sql`sum(${Expenses.amount})`.mapWith(Number),
      totalItem: sql`count(${Expenses.id})`.mapWith(Number),
    })
    .from(Budgets)
    .leftJoin(Expenses, eq(Budgets.id, Expenses.budgetId))
    .where(eq(Budgets.createdBy, createdBy))
    .groupBy(Budgets.id)
    .orderBy(desc(Budgets.id)) : [];

  const incomeList = createdBy ? await db
    .select({
      ...getTableColumns(Incomes),
      totalAmount: sql`SUM(CAST(${Incomes.amount} AS NUMERIC))`.mapWith(Number),
    })
    .from(Incomes)
    .where(eq(Incomes.createdBy, createdBy))
    .groupBy(Incomes.id)
    .orderBy(desc(Incomes.id)) : [];

  const expensesList = createdBy ? await db
    .select({ id: Expenses.id, name: Expenses.name, amount: Expenses.amount, createdAt: Expenses.createdAt })
    .from(Budgets)
    .rightJoin(Expenses, eq(Budgets.id, Expenses.budgetId))
    .where(eq(Budgets.createdBy, createdBy))
    .orderBy(desc(Expenses.id)) : [];

  return { userName, budgetList, incomeList, expensesList };
}

export default async function Dashboard() {
  const { userName, budgetList, incomeList, expensesList } = await fetchData();
  // Basic totals for summary cards (server-side)
  const totalBudget = budgetList.reduce((s,b)=> s + Number(b.amount||0), 0);
  const totalSpent = budgetList.reduce((s,b)=> s + Number(b.totalSpend||0), 0);
  const monthIncome = 0; // wired later via /api/summary/monthly if needed client-side
  const monthSpend = 0;
  return (
    <div className="p-8 bg-">
      <h2 className="font-bold text-4xl">Hi, {userName} 👋</h2>
      <p className="text-gray-500">Here's what happenning with your money, Lets Manage your expense</p>

      {/* Single consolidated AI advice section */}
      <InsightsPanel />
      <QABox />
      <SummaryCards summary={{ totalBudget, totalSpent, monthIncome, monthSpend }} />
      <RecurringList />
      <RulesManager budgets={budgetList} />
      <CSVTools />

      <CardInfo budgetList={budgetList} incomeList={incomeList} />
      <div className="grid grid-cols-1 lg:grid-cols-3 mt-6 gap-5">
        <div className="lg:col-span-2">
          <BarChartDashboard budgetList={budgetList} />

          <ExpenseListTable expensesList={expensesList} />
        </div>
        <div className="grid gap-3 content-start">
          <h2 className="font-bold text-lg">Latest Budgets</h2>
          {budgetList?.length > 0
            ? budgetList.map((budget) => <BudgetItem budget={budget} key={budget.id} />)
            : [1, 2, 3, 4].map((item) => <div key={item} className="h-[140px] w-full bg-slate-200 rounded-lg animate-pulse" />)}
        </div>
      </div>
    </div>
  );
}
