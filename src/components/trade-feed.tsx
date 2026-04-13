"use client";

import { useEffect, useRef } from "react";
import { useTradeStore, type Trade } from "@/store/trades";

type Props = { symbol: string };

const EMPTY_TRADES: Trade[] = [];

function formatTime(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatQty(n: number): string {
  if (n >= 1000) return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (n >= 1)    return n.toFixed(3);
  if (n >= 0.01) return n.toFixed(4);
  return n.toFixed(8);
}

function TradeRow({ trade }: { trade: Trade }) {
  const isBuy  = trade.side === "buy";
  const isSell = trade.side === "sell";
  const sideColor = isBuy ? "text-green-400" : isSell ? "text-red-400" : "text-zinc-500";
  const sideLabel = isBuy ? "B" : isSell ? "S" : "?";

  return (
    <div className="grid grid-cols-[1rem_1fr_1fr_auto] gap-x-2 py-1 border-b border-zinc-900 text-xs tabular-nums items-center">
      <span className={`font-bold ${sideColor}`}>{sideLabel}</span>
      <span className="text-zinc-100">{trade.price.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
      <span className="text-zinc-400">{formatQty(trade.quantity)}</span>
      <span className="text-zinc-600">{formatTime(trade.timestamp)}</span>
    </div>
  );
}

export function TradeFeed({ symbol }: Props) {
  const trades   = useTradeStore((s) => s.trades[symbol] ?? EMPTY_TRADES);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Scroll to top whenever new trades arrive (newest is at top of list)
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [trades]);

  return (
    <div className="flex flex-col min-h-0 flex-1">
      {/* Header */}
      <div className="grid grid-cols-[1rem_1fr_1fr_auto] gap-x-2 pb-1 mb-1 border-b border-zinc-800 text-zinc-600 text-xs uppercase tracking-wider">
        <span />
        <span>Price</span>
        <span>Qty</span>
        <span>Time</span>
      </div>

      {/* Trade list */}
      <div ref={scrollRef} className="overflow-y-auto flex-1">
        {trades.length === 0 ? (
          <p className="text-zinc-700 text-xs py-4 text-center">Waiting for trades…</p>
        ) : (
          trades.slice(0, 50).map((t) => <TradeRow key={t.id} trade={t} />)
        )}
      </div>
    </div>
  );
}
