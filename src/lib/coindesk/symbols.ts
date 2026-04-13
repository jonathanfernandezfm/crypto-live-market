// Maps our internal symbol format (e.g. "BTCUSDT") to CoinDesk/CryptoCompare
// subscription strings (e.g. "5~CCCAGG~BTC~USD").
// Type 5 = aggregate index price across all exchanges.

export const SYMBOLS: Record<string, { from: string; to: string }> = {
  BTCUSDT:  { from: "BTC",  to: "USD" },
  ETHUSDT:  { from: "ETH",  to: "USD" },
  BNBUSDT:  { from: "BNB",  to: "USD" },
  SOLUSDT:  { from: "SOL",  to: "USD" },
  XRPUSDT:  { from: "XRP",  to: "USD" },
  ADAUSDT:  { from: "ADA",  to: "USD" },
  DOGEUSDT: { from: "DOGE", to: "USD" },
  AVAXUSDT: { from: "AVAX", to: "USD" },
  DOTUSDT:  { from: "DOT",  to: "USD" },
  LINKUSDT: { from: "LINK", to: "USD" },
};

// Reverse lookup: "BTC~USD" → "BTCUSDT"
export const PAIR_TO_SYMBOL: Record<string, string> = Object.fromEntries(
  Object.entries(SYMBOLS).map(([symbol, { from, to }]) => [`${from}~${to}`, symbol])
);

export function toSubs(): string[] {
  return Object.values(SYMBOLS).map(({ from, to }) => `5~CCCAGG~${from}~${to}`);
}
