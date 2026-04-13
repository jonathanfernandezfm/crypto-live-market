"use client";

import { useMarketStore } from "@/store/market";
import { TickerRow } from "@/components/ticker-row";
import { MessageCounter } from "@/components/message-counter";
import { LatencyIndicator } from "@/components/latency-indicator";

export function MarketFeed() {
  const connected = useMarketStore((s) => s.connected);
  const symbols = useMarketStore((s) => s.symbols);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 font-mono">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold tracking-tight">Live Market</h1>
        <div className="flex items-center gap-4 text-sm text-zinc-400">
          <MessageCounter />
          <LatencyIndicator />
          <span className="flex items-center gap-1.5">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                connected ? "bg-green-500" : "bg-red-500"
              }`}
            />
            {connected ? "connected" : "disconnected"}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse table-fixed">
          <colgroup>
            <col className="w-32" />
            <col className="w-36" />
            <col className="w-32" />
            <col className="w-28" />
            <col className="w-36" />
            <col className="w-36" />
            <col className="w-36" />
          </colgroup>
          <thead>
            <tr className="text-zinc-500 text-xs uppercase tracking-wider border-b border-zinc-800">
              <th className="text-left py-2 pr-6">Symbol</th>
              <th className="text-right py-2 pr-6">Price</th>
              <th className="text-right py-2 pr-6">Change</th>
              <th className="text-right py-2 pr-6">Change %</th>
              <th className="text-right py-2 pr-6">High</th>
              <th className="text-right py-2 pr-6">Low</th>
              <th className="text-right py-2">Volume</th>
            </tr>
          </thead>
          <tbody>
            {symbols.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-12 text-zinc-600">
                  {connected
                    ? "Waiting for data…"
                    : "Connecting to ws://localhost:8765…"}
                </td>
              </tr>
            )}
            {symbols.map((symbol) => (
              <TickerRow key={symbol} symbol={symbol} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
