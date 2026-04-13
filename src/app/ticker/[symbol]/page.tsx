import Link from "next/link";
import { TickerLayout } from "@/components/ticker-layout";

type Props = { params: Promise<{ symbol: string }> };

export default async function TickerPage({ params }: Props) {
  const { symbol } = await params;

  return (
    <div className="h-dvh overflow-hidden bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 font-mono">
      {/* Header */}
      <div className="flex items-center gap-4 mb-4 sm:mb-6 shrink-0">
        <Link
          href="/"
          className="text-zinc-500 hover:text-zinc-300 transition-colors text-sm"
        >
          ← Market
        </Link>
        <span className="text-zinc-700">/</span>
        <span className="text-zinc-300 text-sm">{symbol}</span>
      </div>

      <TickerLayout symbol={symbol} />
    </div>
  );
}
