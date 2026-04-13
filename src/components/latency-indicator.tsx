"use client";

import { useMarketStore } from "@/store/market";

export function LatencyIndicator() {
  const latencyMs = useMarketStore((s) => s.latencyMs);

  if (latencyMs === null) return <span className="text-zinc-600">data age: —</span>;

  const color =
    latencyMs < 1000  ? "text-green-400" :
    latencyMs < 3000  ? "text-yellow-400" :
    "text-red-400";

  const display = latencyMs < 1000
    ? `${latencyMs}ms`
    : `${(latencyMs / 1000).toFixed(1)}s`;

  return (
    <span className={color} title="Avg time from exchange trade to your screen">
      data age: {display}
    </span>
  );
}
