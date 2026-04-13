import type { Trade } from "@/store/trades";
import { SYMBOLS } from "@/lib/coindesk/symbols";

// Binance uses lowercase symbol names (e.g. "btcusdt").
// Map to our internal keys (e.g. "BTCUSDT").
const BINANCE_TO_SYMBOL: Record<string, string> = Object.fromEntries(
  Object.keys(SYMBOLS).map((s) => [s.toLowerCase(), s])
);

// Combined-stream subscription names, one per symbol.
// Passed to: wss://stream.binance.com:9443/stream?streams=<joined>
export function toBinanceStreams(): string[] {
  return Object.keys(SYMBOLS).map((s) => `${s.toLowerCase()}@trade`);
}

// Binance combined-stream wraps each payload:
//   { "stream": "btcusdt@trade", "data": { "e": "trade", ... } }
//
// Relevant fields in data:
//   s  — symbol (e.g. "BTCUSDT")
//   t  — trade ID
//   p  — price (string)
//   q  — quantity (string)
//   T  — trade time (Unix ms)
//   m  — true = buyer is market maker → taker is seller → SELL
//         false = buyer is taker                         → BUY
//
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseBinanceTradeMsg(msg: Record<string, any>): Trade | null {
  const data = msg.data ?? msg; // handle both wrapped (combined stream) and raw
  if (data.e !== "trade") return null;

  const symbol = BINANCE_TO_SYMBOL[String(data.s ?? "").toLowerCase()];
  if (!symbol) return null;

  const price    = Number(data.p);
  const quantity = Number(data.q);
  if (!price) return null;

  return {
    id:        String(data.t),
    symbol,
    exchange:  "Binance",
    price,
    quantity,
    total:     price * quantity,
    side:      data.m === true ? "sell" : data.m === false ? "buy" : "unknown",
    timestamp: Number(data.T),
  };
}
