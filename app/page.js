import { Button } from "@/components/ui/button";
import Image from "next/image";
import Header from "./_components/Header";
import { currentUser } from "@clerk/nextjs";
import { redirect } from "next/navigation";

export default async function Home() {
  const user = await currentUser();
  if (user) {
    redirect("/dashboard");
  }
  return (
    <div>
      <Header />
      <div className="mb-8 text-center mt-6">
        <h1 className="text-3xl font-bold">FinsightAI</h1>
        <p className="mt-2 text-sm text-gray-600">
          Track budgets, expenses, and incomes — with AI-powered insights.
        </p>
      </div>
    </div>
  );
}
