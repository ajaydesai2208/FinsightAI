"use client";
import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
const PlaidLinkPortal = dynamic(() => import("./PlaidLinkPortal"), { ssr: false });
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function LinkBankButton({ onLinked }) {
  const [linkToken, setLinkToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showLink, setShowLink] = useState(false);

  const fetchLinkToken = useCallback(async () => {
    const res = await fetch("/api/plaid/create-link-token", { method: "POST" });
    if (!res.ok) throw new Error("Failed to create link token");
    const data = await res.json();
    setLinkToken(data.link_token);
  }, []);

  useEffect(() => {
    fetchLinkToken().catch(() => toast("Failed to init Plaid Link"));
  }, [fetchLinkToken]);

  const onSuccess = useCallback(async (public_token, metadata) => {
    try {
      setLoading(true);
      const res = await fetch("/api/plaid/exchange-public-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ public_token, institution_name: metadata?.institution?.name }),
      });
      if (res.ok) {
        toast("Bank linked!");
        onLinked?.();
      } else {
        const payload = await res.json().catch(() => ({}));
        toast(payload?.error || "Failed to link bank");
      }
    } finally {
      setLoading(false);
      setShowLink(false);
    }
  }, [onLinked]);

  return (
    <>
      <Button
        disabled={loading}
        className="rounded-full"
        onClick={async () => {
          if (!linkToken) {
            try { await fetchLinkToken(); } catch { return; }
          }
          setShowLink(true);
        }}
      >
        {loading ? "Linking..." : "Link bank"}
      </Button>
      {showLink && linkToken && (
        <PlaidLinkPortal token={linkToken} onSuccess={onSuccess} onExit={() => setShowLink(false)} onDone={() => setShowLink(false)} />
      )}
    </>
  );
}


