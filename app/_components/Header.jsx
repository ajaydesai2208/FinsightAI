"use client";
import React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useUser, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { useTheme } from "next-themes";
function Header() {
  const { user, isSignedIn } = useUser();
  const { theme, setTheme } = useTheme();
  return (
    <div className="p-5 flex justify-between items-center border shadow-sm bg-card text-card-foreground">
      <div className="flex flex-row items-center">
        <Image src={"/chart-donut.svg"} alt="logo" width={40} height={25} />
        <span className="font-bold text-xl">FinsightAI</span>
      </div>
      <div className="flex gap-3  items-center">
        <Button variant="outline" className="rounded-full" onClick={()=> setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? "Light" : "Dark"}</Button>
        <Link href={"/dashboard"}>
          <Button variant="outline" className="rounded-full">
            Dashboard
          </Button>
        </Link>
        {isSignedIn ? (
          <UserButton />
        ) : (
          <Link href={"/sign-in"}>
            <Button className="rounded-full">Get Started</Button>
          </Link>
        )}
      </div>
    </div>
  );
}

export default Header;
