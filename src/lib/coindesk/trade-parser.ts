import type { Trade, TradeSide } from "@/store/trades";
import { SYMBOLS, PAIR_TO_SYMBOL } from "./symbols";

// Exchanges to subscribe to for each symbol.
// Only USD-quoted pairs on liquid venues.
export const TRADE_EXCHANGES = ["Coinbase", "Kraken", "Bitstamp", "Gemini"];

// Generates type-0 subscription strings for all symbols × exchanges.
// Format: "0~{Exchange}~{FROM}~{TO}"
export function toTradeSubs(): string[] {
  const subs: string[] = [];
  for (const { from, to } of Object.values(SYMBOLS)) {
    for (const exchange of TRADE_EXCHANGES) {
      subs.push(`0~${exchange}~${from}~${to}`);
    }
  }
  return subs;
}

function sideFromFlags(flags: number): TradeSide {
  if (flags & 1) return "sell";
  if (flags & 2) return "buy";
  return "unknown";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseTradeMsg(msg: Record<string, any>): Trade | null {
  const from: string = msg.FROMSYMBOL;
  const to: string   = msg.TOSYMBOL;
  if (!from || !to || !msg.PRICE) return null;

  const symbol = PAIR_TO_SYMBOL[`${from}~${to}`];
  if (!symbol) return null;

  return {
    id:        String(msg.ID ?? `${msg.TIMESTAMP}-${Math.random()}`),
    symbol,
    exchange:  String(msg.MARKET ?? ""),
    price:     Number(msg.PRICE),
    quantity:  Number(msg.QUANTITY ?? 0),
    total:     Number(msg.TOTAL ?? 0),
    side:      sideFromFlags(Number(msg.FLAGS ?? 0)),
    timestamp: Number(msg.TIMESTAMP ?? 0) * 1000,
  };
}
