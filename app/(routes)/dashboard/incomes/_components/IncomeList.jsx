"use client";
import React from "react";
import CreateIncomes from "./CreateIncomes";
// moved to API route
import { useUser } from "@clerk/nextjs";
import IncomeItem from "./IncomeItem";
import useSWR from "swr";

function IncomeList() {
  const { user } = useUser();
  const fetcher=(url)=> fetch(url,{cache:'no-store'}).then(r=>r.json());
  const { data, isLoading, mutate } = useSWR(user?"/api/incomes":null, fetcher);
  const incomelist = Array.isArray(data?.data)?data.data:[];
  const getIncomelist = async()=> { await mutate(); }

  return (
    <div className="mt-7">
      <div
        className="grid grid-cols-1
        md:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        <CreateIncomes refreshData={() => getIncomelist()} />
        {isLoading ? (
          [1,2,3].map((i)=> (<div key={i} className="w-full bg-secondary rounded-lg h-[150px] animate-pulse"></div>))
        ) : incomelist?.length > 0
          ? incomelist.map((budget) => (
              <IncomeItem budget={budget} key={budget.id} />
            ))
          : [1, 2, 3, 4, 5].map((item, index) => (
              <div key={index} className="w-full bg-secondary rounded-lg h-[150px] animate-pulse"></div>
            ))}
      </div>
    </div>
  );
}

export default IncomeList;
