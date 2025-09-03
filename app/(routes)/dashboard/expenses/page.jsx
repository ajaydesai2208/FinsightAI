"use client"
import React, { useEffect, useState } from 'react'
import useSWR from 'swr'
import ExpenseListTable from './_components/ExpenseListTable';
import { useUser } from '@clerk/nextjs';

function ExpensesScreen() {
  const {user}=useUser();
  const fetcher=(url)=> fetch(url,{cache:'no-store'}).then(r=>r.json());
  const { data, isLoading, mutate } = useSWR(user?'/api/expenses':null, fetcher);
  const expensesList = Array.isArray(data?.data)?data.data:[];
  const getAllExpenses = async()=>{ await mutate(); }
  return (
    <div className='p-10'>
      <h2 className='font-bold text-3xl'>My Expenses</h2>

        {isLoading ? (
          <div className="h-[200px] w-full bg-slate-200 rounded-lg animate-pulse mt-3" />
        ) : (
          <ExpenseListTable refreshData={()=>getAllExpenses()}
          expensesList={expensesList}
          />
        )}
    </div>
  )
}

export default ExpensesScreen