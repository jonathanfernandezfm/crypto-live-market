import Link from "next/link";
import { TickerChart } from "@/components/ticker-chart";
import { TickerSidebar } from "@/components/ticker-sidebar";
import { TradeFeed } from "@/components/trade-feed";

type Props = { params: Promise<{ symbol: string }> };

export default async function TickerPage({ params }: Props) {
  const { symbol } = await params;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-6 font-mono">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/"
          className="text-zinc-500 hover:text-zinc-300 transition-colors text-sm"
        >
          ← Market
        </Link>
        <span className="text-zinc-700">/</span>
        <span className="text-zinc-300 text-sm">{symbol}</span>
      </div>

      {/* Chart + Right column */}
      <div className="flex gap-6 flex-1 min-h-0">
        {/* Chart */}
        <div className="flex-1 min-h-[500px]">
          <TickerChart symbol={symbol} />
        </div>

        {/* Right column: sidebar + trade feed */}
        <div className="w-64 shrink-0 flex flex-col gap-6 min-h-0">
          <TickerSidebar symbol={symbol} />
          <div className="flex flex-col flex-1 min-h-0">
            <p className="text-zinc-600 text-xs uppercase tracking-wider mb-2">Live Trades</p>
            <TradeFeed symbol={symbol} />
          </div>
        </div>
      </div>
    </div>
  );
}
