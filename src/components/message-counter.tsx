"use client";

import { useMarketStore } from "@/store/market";

export function MessageCounter() {
  const messageCount = useMarketStore((s) => s.messageCount);
  return <span>msgs: {messageCount.toLocaleString()}</span>;
}
