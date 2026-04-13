"use client";

import { useMarketStore } from "@/store/market";

type Props = { symbol: string };

function Row({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex justify-between items-center py-2.5 border-b border-zinc-900">
      <span className="text-zinc-500 text-xs uppercase tracking-wider">{label}</span>
      <span className={`text-sm tabular-nums font-mono ${className ?? "text-zinc-100"}`}>{value}</span>
    </div>
  );
}

export function TickerSidebar({ symbol }: Props) {
  const t = useMarketStore((s) => s.tickers[symbol]);
  const latencyMs = useMarketStore((s) => s.latencyMs);

  if (!t) return null;

  const up = t.change >= 0;
  const changeColor = up ? "text-green-400" : "text-red-400";
  const fmt = (n: number, digits = 2) =>
    n.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: 6 });

  const latencyDisplay = latencyMs === null
    ? "—"
    : latencyMs < 1000
    ? `${latencyMs}ms`
    : `${(latencyMs / 1000).toFixed(1)}s`;

  return (
    <aside className="flex flex-col gap-6 font-mono">
      {/* Price block */}
      <div>
        <p className="text-zinc-500 text-xs uppercase tracking-wider mb-1">{symbol}</p>
        <p className="text-3xl font-bold text-zinc-100 tabular-nums">${fmt(t.price)}</p>
        <p className={`text-sm tabular-nums mt-0.5 ${changeColor}`}>
          {up ? "+" : ""}{fmt(t.change)} ({up ? "+" : ""}{t.changePct.toFixed(2)}%)
        </p>
      </div>

      {/* OHLC */}
      <div>
        <p className="text-zinc-600 text-xs uppercase tracking-wider mb-1">Daily OHLC</p>
        <Row label="Open"  value={`$${fmt(t.open)}`} />
        <Row label="High"  value={`$${fmt(t.high)}`} className="text-green-400" />
        <Row label="Low"   value={`$${fmt(t.low)}`}  className="text-red-400" />
        <Row label="Close" value={`$${fmt(t.price)}`} />
      </div>

      {/* Stats */}
      <div>
        <p className="text-zinc-600 text-xs uppercase tracking-wider mb-1">Stats</p>
        <Row label="Volume 24h" value={t.volume.toLocaleString(undefined, { maximumFractionDigits: 2 })} />
        <Row label="Data age"   value={latencyDisplay} />
      </div>
    </aside>
  );
}
