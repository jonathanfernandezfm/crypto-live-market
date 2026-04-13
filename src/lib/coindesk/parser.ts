import type { Ticker } from "@/store/market";
import { PAIR_TO_SYMBOL } from "./symbols";

// Type 5 — CryptoCompare aggregate index (CCCAGG).
// The server sends JSON. Delta messages only include changed fields,
// so we accumulate state per symbol and merge each update in.

type SymbolState = {
  price:     number;
  open:      number;
  high:      number;
  low:       number;
  volume24h: number;
  lastUpdate: number;
};

const state: Record<string, SymbolState> = {};

function getState(symbol: string): SymbolState {
  if (!state[symbol]) {
    state[symbol] = { price: 0, open: 0, high: 0, low: 0, volume24h: 0, lastUpdate: 0 };
  }
  return state[symbol];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseType5(msg: Record<string, any>): Ticker | null {
  const from: string = msg.FROMSYMBOL;
  const to:   string = msg.TOSYMBOL;
  if (!from || !to) return null;

  const symbol = PAIR_TO_SYMBOL[`${from}~${to}`];
  if (!symbol) return null;

  const s = getState(symbol);

  if (msg.PRICE       !== undefined) s.price     = msg.PRICE;
  if (msg.OPENDAY     !== undefined) s.open      = msg.OPENDAY;
  if (msg.HIGHDAY     !== undefined) s.high      = msg.HIGHDAY;
  if (msg.LOWDAY      !== undefined) s.low       = msg.LOWDAY;
  if (msg.VOLUME24HOUR!== undefined) s.volume24h = msg.VOLUME24HOUR;
  if (msg.LASTUPDATE  !== undefined) s.lastUpdate = msg.LASTUPDATE;

  // Seed open/high/low from 24h fields if daily fields not yet received
  if (!s.open && msg.OPEN24HOUR)  s.open = msg.OPEN24HOUR;
  if (!s.high && msg.HIGH24HOUR)  s.high = msg.HIGH24HOUR;
  if (!s.low  && msg.LOW24HOUR)   s.low  = msg.LOW24HOUR;

  if (!s.price) return null;

  const change    = s.price - s.open;
  const changePct = s.open ? (change / s.open) * 100 : 0;

  return {
    symbol,
    price:     s.price,
    open:      s.open,
    high:      s.high,
    low:       s.low,
    change,
    changePct,
    volume:    s.volume24h,
    timestamp: s.lastUpdate ? s.lastUpdate * 1000 : Date.now(),
  };
}

export const MSG_TYPE = {
  TICKER:           "5",
  SUBSCRIBE_COMPLETE: "16",
  LOAD_COMPLETE:    "3",
  CONNECTED:        "20",
  HEARTBEAT:        "999",
} as const;
