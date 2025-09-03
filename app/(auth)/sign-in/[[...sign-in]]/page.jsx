"use client";
import React from "react";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold">Welcome to FinsightAI</h1>
        <p className="mt-1 text-sm text-gray-600">
          Sign in to track budgets, expenses, and incomes — with AI-powered insights.
        </p>
      </div>

      <SignIn signUpUrl="/sign-up" afterSignInUrl="/" afterSignUpUrl="/" />
    </div>
  );
}
