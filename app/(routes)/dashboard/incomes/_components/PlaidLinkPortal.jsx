"use client";
import React from "react";
import { usePlaidLink } from "react-plaid-link";

export default function PlaidLinkPortal({ token, onSuccess, onExit, onDone }) {
  const { open, ready } = usePlaidLink({ token, onSuccess, onExit });
  React.useEffect(() => {
    if (ready) open();
  }, [ready, open]);
  return null;
}


