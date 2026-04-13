import { create } from "zustand";

export type TradeSide = "buy" | "sell" | "unknown";

export type Trade = {
  id: string;
  symbol: string;
  exchange: string;
  price: number;
  quantity: number;
  total: number;
  side: TradeSide;
  timestamp: number; // Unix ms
};

type TradeStore = {
  trades: Record<string, Trade[]>;
  addTrades: (symbol: string, incoming: Trade[]) => void;
};

const MAX_TRADES = 100;

export const useTradeStore = create<TradeStore>((set) => ({
  trades: {},
  addTrades: (symbol, incoming) =>
    set((s) => {
      const existing = s.trades[symbol] ?? [];
      const merged = [...incoming, ...existing].slice(0, MAX_TRADES);
      return { trades: { ...s.trades, [symbol]: merged } };
    }),
}));
