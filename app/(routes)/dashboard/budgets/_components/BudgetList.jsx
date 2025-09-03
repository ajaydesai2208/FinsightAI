"use client"
import React from 'react'
import CreateBudget from './CreateBudget'
import { useUser } from '@clerk/nextjs'
import BudgetItem from './BudgetItem'
import useSWR from 'swr'

function BudgetList() {
  const {user}=useUser();
  const fetcher=(url)=> fetch(url,{cache:'no-store'}).then(r=>r.json());
  const { data, isLoading, mutate } = useSWR(user?'/api/budgets':null, fetcher);
  const budgetList = Array.isArray(data?.data)?data.data:[];
  const getBudgetList = async()=> { await mutate(); }

  return (
    <div className='mt-7'>
        <div className='grid grid-cols-1
        md:grid-cols-2 lg:grid-cols-3 gap-5'>
        <CreateBudget refreshData={()=>getBudgetList()}/>
        {isLoading ? (
          [1,2,3].map((i)=> (<div key={i} className='w-full bg-secondary rounded-lg h-[150px] animate-pulse'></div>))
        ) : budgetList?.length>0? budgetList.map((budget)=> (
          <BudgetItem budget={budget} key={budget.id} />
        ))
      :[1,2,3,4,5].map((item,index)=>(
        <div key={index} className='w-full bg-secondary rounded-lg h-[150px] animate-pulse'>

        </div>
      ))
      }
        </div>
       
    </div>
  )
}

export default BudgetList