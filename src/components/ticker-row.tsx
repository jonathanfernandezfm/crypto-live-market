"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { useMarketStore } from "@/store/market";

type Props = { symbol: string };

export function TickerRow({ symbol }: Props) {
  const t = useMarketStore((s) => s.tickers[symbol]);

  const router = useRouter();
  const flashCount = useRef(0);
  flashCount.current += 1;
  const animName = flashCount.current % 2 === 0 ? "row-flash-a" : "row-flash-b";

  if (!t) return null;

  const up = t.change >= 0;
  const color = up ? "text-green-400" : "text-red-400";

  return (
    <tr
      onClick={() => router.push(`/ticker/${symbol}`)}
      className="border-b border-zinc-900 hover:bg-zinc-900/50 transition-colors cursor-pointer"
      style={{ animationName: animName, animationDuration: "600ms", animationTimingFunction: "ease-out" }}
    >
      <td className="py-2.5 pr-6 font-semibold">{t.symbol}</td>
      <td className="py-2.5 pr-6 text-right tabular-nums">
        {t.price.toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 6,
        })}
      </td>
      <td className={`py-2.5 pr-6 text-right tabular-nums ${color}`}>
        {up ? "+" : ""}
        {t.change.toFixed(4)}
      </td>
      <td className={`py-2.5 pr-6 text-right tabular-nums ${color}`}>
        {up ? "+" : ""}
        {t.changePct.toFixed(2)}%
      </td>
      <td className="py-2.5 pr-6 text-right tabular-nums text-zinc-400">
        {t.high.toLocaleString(undefined, { maximumFractionDigits: 6 })}
      </td>
      <td className="py-2.5 pr-6 text-right tabular-nums text-zinc-400">
        {t.low.toLocaleString(undefined, { maximumFractionDigits: 6 })}
      </td>
      <td className="py-2.5 text-right tabular-nums text-zinc-400 overflow-hidden">
        {t.volume.toFixed(2)}
      </td>
    </tr>
  );
}
