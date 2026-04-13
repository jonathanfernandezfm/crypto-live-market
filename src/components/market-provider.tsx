"use client";

import { useCoinDeskSocket } from "@/hooks/useCoinDeskSocket";
import { useBinanceTradeSocket } from "@/hooks/useBinanceTradeSocket";
import { useHistoricalData } from "@/hooks/useHistoricalData";

// Mounts all data connections once at the root so they persist across route changes.
// - CoinDesk  → aggregate price feed (type-5, per-symbol OHLCV)
// - Binance   → individual trade feed (free public stream, no API key needed)
// - Historical → seeds 24h of minute candles on startup
export function MarketProvider({ children }: { children: React.ReactNode }) {
  useCoinDeskSocket();
  useBinanceTradeSocket();
  useHistoricalData();
  return <>{children}</>;
}
