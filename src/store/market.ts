import { create } from "zustand";

export type Ticker = {
  symbol: string;
  price: number;
  open: number;
  high: number;
  low: number;
  change: number;
  changePct: number;
  volume: number;
  timestamp: number;
};

export type PricePoint = {
  time: number;  // Unix seconds (what Lightweight Charts expects)
  value: number;
};

type MarketStore = {
  tickers: Record<string, Ticker>;
  symbols: string[];
  priceHistory: Record<string, PricePoint[]>;
  connected: boolean;
  messageCount: number;
  latencyMs: number | null;
  setConnected: (connected: boolean) => void;
  applyTicker: (ticker: Ticker) => void;
  setLatency: (ms: number) => void;
  seedHistory: (symbol: string, points: PricePoint[]) => void;
};

const MAX_HISTORY = 500;

export const useMarketStore = create<MarketStore>((set) => ({
  tickers: {},
  symbols: [],
  priceHistory: {},
  connected: false,
  messageCount: 0,
  latencyMs: null,
  setConnected: (connected) => set({ connected }),
  setLatency: (ms) => set({ latencyMs: ms }),
  seedHistory: (symbol, points) =>
    set((s) => ({
      priceHistory: { ...s.priceHistory, [symbol]: points },
    })),
  applyTicker: (ticker) =>
    set((s) => {
      const isNew = !(ticker.symbol in s.tickers);
      const timeSec = Math.floor(ticker.timestamp / 1000);
      const existing = s.priceHistory[ticker.symbol] ?? [];
      const lastPoint = existing[existing.length - 1];
      const newPoint: PricePoint = { time: timeSec, value: ticker.price };

      // Only append if timestamp advanced — avoids duplicate times in the chart
      const history =
        lastPoint?.time === timeSec
          ? existing
          : existing.length >= MAX_HISTORY
          ? [...existing.slice(1), newPoint]
          : [...existing, newPoint];

      return {
        messageCount: s.messageCount + 1,
        tickers: { ...s.tickers, [ticker.symbol]: ticker },
        symbols: isNew ? [...s.symbols, ticker.symbol].sort() : s.symbols,
        priceHistory: { ...s.priceHistory, [ticker.symbol]: history },
      };
    }),
}));
