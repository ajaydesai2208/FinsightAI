"use client";
import React, { useEffect } from "react";
import SideNav from "./_components/SideNav";
import DashboardHeader from "./_components/DashboardHeader";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

function DashboardLayout({ children }) {
  const { user } = useUser();
  const router = useRouter();
  useEffect(() => {
    user && checkUserBudgets();
  }, [user]);

  const checkUserBudgets = async () => {
    try {
      const res = await fetch("/api/budgets", { cache: "no-store" });
      if (!res.ok) return; // fail open to avoid client crash
      const payload = await res.json();
      const list = Array.isArray(payload?.data) ? payload.data : [];
      if (list.length === 0) {
        router.replace("/dashboard/budgets");
      }
    } catch (e) {
      // no-op: avoid breaking navigation
    }
  };
  return (
    <div>
      <div className="fixed md:w-64 hidden md:block ">
        <SideNav />
      </div>
      <div className="md:ml-64 ">
        <DashboardHeader />
        {children}
      </div>
    </div>
  );
}

export default DashboardLayout;
