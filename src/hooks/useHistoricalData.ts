"use client";

import { useEffect } from "react";
import { useMarketStore, type PricePoint } from "@/store/market";
import { SYMBOLS } from "@/lib/coindesk/symbols";

const API_KEY = process.env.NEXT_PUBLIC_COINDESK_API_KEY ?? "";
const BASE = "https://min-api.cryptocompare.com/data/v2/histominute";

async function fetchHistory(from: string, to: string): Promise<PricePoint[]> {
  const url = `${BASE}?fsym=${from}&tsym=${to}&limit=1440&api_key=${API_KEY}`;
  const res = await fetch(url);
  const json = await res.json();
  if (json.Response !== "Success") return [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (json.Data.Data as any[])
    .filter((d) => d.close > 0)
    .map((d) => ({ time: d.time as number, value: d.close as number }));
}

export function useHistoricalData() {
  const seedHistory = useMarketStore((s) => s.seedHistory);

  useEffect(() => {
    const entries = Object.entries(SYMBOLS);
    Promise.all(
      entries.map(([, { from, to }]) => fetchHistory(from, to))
    ).then((results) => {
      entries.forEach(([symbol], i) => {
        if (results[i].length) seedHistory(symbol, results[i]);
      });
    });
  }, [seedHistory]);
}
