"use client";
import React from "react";
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold">Create your FinsightAI account</h1>
        <p className="mt-1 text-sm text-gray-600">
          Get started tracking budgets, expenses, and incomes — with AI-powered insights.
        </p>
      </div>

      <SignUp signInUrl="/sign-in" afterSignUpUrl="/" afterSignInUrl="/" />
    </div>
  );
}
