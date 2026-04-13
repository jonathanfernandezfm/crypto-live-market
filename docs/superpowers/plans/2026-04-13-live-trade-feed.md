# Live Trade Feed Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a real-time scrolling trade feed to the ticker detail page showing individual buy/sell trades streamed via WebSocket from CryptoCompare's type `0~` trade channel.

**Architecture:** Add trade subscriptions to the existing single WebSocket connection in `useCoinDeskSocket` (the free tier only allows 1 concurrent socket). Trades accumulate in a dedicated Zustand store, batched every 150ms before flushing to React to prevent per-trade renders. The feed renders in the right column of the ticker detail page below the existing sidebar.

**Tech Stack:** Zustand (trade store), CryptoCompare type `0~` WebSocket messages, `setInterval` batching, Next.js App Router, Tailwind CSS

---

## Codebase Context

**Project root:** `/Users/jonathanfm/Documents/personal/live-market`

**Existing WebSocket connection:** `src/hooks/useCoinDeskSocket.ts` — connects to `wss://streamer.cryptocompare.com/v2?api_key=...`. Currently subscribes to type `5~CCCAGG~{FROM}~{TO}` (aggregate price). **Must reuse this same connection** — free tier = 1 socket.

**Existing store:** `src/store/market.ts` — Zustand store for tickers/price history. Do NOT add trades here; keep them in a separate store.

**Ticker detail page:** `src/app/ticker/[symbol]/page.tsx` — two-column layout: chart (left) + sidebar (right). Trade feed goes in the right column below the sidebar.

**Symbol map:** `src/lib/coindesk/symbols.ts` — `SYMBOLS` maps e.g. `BTCUSDT` → `{ from: "BTC", to: "USD" }`. Use `PAIR_TO_SYMBOL` reverse lookup in the trade parser.

**Simulator:** `simulator/server.js` — local dev server that broadcasts ticker messages. Needs trade messages added so the feed works without hitting live API.

**After each task: run `npm run build` to confirm no TypeScript errors.**

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `src/store/trades.ts` | **CREATE** | Zustand store: trade list per symbol, `addTrades` batch action |
| `src/lib/coindesk/trade-parser.ts` | **CREATE** | Parse type `0` JSON messages → `Trade` objects; exchange subscription list |
| `src/hooks/useCoinDeskSocket.ts` | **MODIFY** | Add type `0` subscriptions + route incoming trade messages to trade store via buffer |
| `src/components/trade-feed.tsx` | **CREATE** | Scrolling trade list component, subscribes to trade store |
| `src/app/ticker/[symbol]/page.tsx` | **MODIFY** | Add `TradeFeed` to right column below sidebar |
| `simulator/server.js` | **MODIFY** | Emit random trade messages alongside ticker messages |

---

## Task 1: Trade Store

**Files:**
- Create: `src/store/trades.ts`

- [ ] **Step 1: Create the trade store**

Create `/Users/jonathanfm/Documents/personal/live-market/src/store/trades.ts`:

```ts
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
```

- [ ] **Step 2: Verify build passes**

```bash
cd /Users/jonathanfm/Documents/personal/live-market && npm run build
```

Expected: `✓ Compiled successfully`

- [ ] **Step 3: Commit**

```bash
cd /Users/jonathanfm/Documents/personal/live-market
git add src/store/trades.ts
git commit -m "feat: add trade store"
```

---

## Task 2: Trade Parser and Exchange Subscriptions

**Files:**
- Create: `src/lib/coindesk/trade-parser.ts`

CryptoCompare type `0` messages arrive as JSON. Example:
```json
{
  "TYPE": "0",
  "MARKET": "Coinbase",
  "FROMSYMBOL": "BTC",
  "TOSYMBOL": "USD",
  "FLAGS": 2,
  "PRICE": 70833.5,
  "QUANTITY": 0.0023,
  "TOTAL": 162.92,
  "ID": "123456789",
  "TIMESTAMP": 1776074415
}
```

FLAGS bitmask: `1` = sell, `2` = buy, anything else = unknown.

- [ ] **Step 1: Create the trade parser**

Create `/Users/jonathanfm/Documents/personal/live-market/src/lib/coindesk/trade-parser.ts`:

```ts
import type { Trade, TradeSide } from "@/store/trades";
import { PAIR_TO_SYMBOL } from "./symbols";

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
```

- [ ] **Step 2: Verify build passes**

```bash
cd /Users/jonathanfm/Documents/personal/live-market && npm run build
```

- [ ] **Step 3: Commit**

```bash
cd /Users/jonathanfm/Documents/personal/live-market
git add src/lib/coindesk/trade-parser.ts
git commit -m "feat: add trade message parser and exchange subscriptions"
```

---

## Task 3: Extend useCoinDeskSocket with Trade Subscriptions

**Files:**
- Modify: `src/hooks/useCoinDeskSocket.ts`

This is the critical task. We must:
1. Add `toTradeSubs()` to the `SubAdd` message sent on connect
2. Buffer incoming type `0` messages and flush to the trade store every 150ms (prevents per-trade renders)
3. Route them via `parseTradeMsg`

- [ ] **Step 1: Update the hook**

Replace the full contents of `/Users/jonathanfm/Documents/personal/live-market/src/hooks/useCoinDeskSocket.ts`:

```ts
"use client";

import { useEffect } from "react";
import { useMarketStore } from "@/store/market";
import { useTradeStore, type Trade } from "@/store/trades";
import { toSubs } from "@/lib/coindesk/symbols";
import { parseType5, MSG_TYPE } from "@/lib/coindesk/parser";
import { toTradeSubs, parseTradeMsg } from "@/lib/coindesk/trade-parser";

const WS_URL = "wss://streamer.cryptocompare.com/v2";
const API_KEY = process.env.NEXT_PUBLIC_COINDESK_API_KEY ?? "";
const FLUSH_INTERVAL_MS = 150;

export function useCoinDeskSocket() {
  const setConnected = useMarketStore((s) => s.setConnected);
  const applyTicker  = useMarketStore((s) => s.applyTicker);
  const setLatency   = useMarketStore((s) => s.setLatency);
  const addTrades    = useTradeStore((s) => s.addTrades);

  useEffect(() => {
    if (!API_KEY || API_KEY === "your_api_key_here") {
      console.warn("[CoinDesk] No API key set in NEXT_PUBLIC_COINDESK_API_KEY");
      return;
    }

    let ws: WebSocket;
    let reconnectTimer: ReturnType<typeof setTimeout>;
    let flushTimer: ReturnType<typeof setInterval>;
    const latencySamples: number[] = [];

    // Keyed buffer: symbol → Trade[] accumulated between flushes
    const buffer = new Map<string, Trade[]>();

    function flush() {
      if (!buffer.size) return;
      buffer.forEach((trades, symbol) => {
        if (trades.length) addTrades(symbol, trades);
      });
      buffer.clear();
    }

    function connect() {
      ws = new WebSocket(`${WS_URL}?api_key=${API_KEY}`);

      ws.onopen = () => {
        console.log("[CoinDesk] Connected");
        setConnected(true);
        ws.send(JSON.stringify({
          action: "SubAdd",
          subs: [...toSubs(), ...toTradeSubs()],
        }));
        flushTimer = setInterval(flush, FLUSH_INTERVAL_MS);
      };

      ws.onclose = () => {
        console.log("[CoinDesk] Disconnected, reconnecting in 3s…");
        setConnected(false);
        clearInterval(flushTimer);
        buffer.clear();
        reconnectTimer = setTimeout(connect, 3000);
      };

      ws.onerror = (e) => {
        console.error("[CoinDesk] WebSocket error", e);
        ws.close();
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        const type = String(msg.TYPE);

        if (type === MSG_TYPE.HEARTBEAT) return;

        if (type === MSG_TYPE.TICKER) {
          const ticker = parseType5(msg as Record<string, number | string>);
          if (ticker) {
            applyTicker(ticker);
            const lastUpdate = msg.LASTUPDATE as number | undefined;
            if (lastUpdate) {
              const sample = Date.now() - lastUpdate * 1000;
              latencySamples.push(sample);
              if (latencySamples.length > 10) latencySamples.shift();
              const avg = Math.round(
                latencySamples.reduce((a, b) => a + b, 0) / latencySamples.length
              );
              setLatency(avg);
            }
          }
          return;
        }

        // Type 0 — individual trade
        if (type === "0") {
          const trade = parseTradeMsg(msg as Record<string, unknown>);
          if (trade) {
            const existing = buffer.get(trade.symbol) ?? [];
            existing.push(trade);
            buffer.set(trade.symbol, existing);
          }
          return;
        }

        console.debug("[CoinDesk] msg type", type, msg);
      };
    }

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      clearInterval(flushTimer);
      ws?.close();
    };
  }, [setConnected, applyTicker, setLatency, addTrades]);
}
```

- [ ] **Step 2: Verify build passes**

```bash
cd /Users/jonathanfm/Documents/personal/live-market && npm run build
```

- [ ] **Step 3: Commit**

```bash
cd /Users/jonathanfm/Documents/personal/live-market
git add src/hooks/useCoinDeskSocket.ts
git commit -m "feat: subscribe to type-0 trade messages with 150ms batching"
```

---

## Task 4: Add Trade Simulation to Simulator

**Files:**
- Modify: `simulator/server.js`

Add a `randomTrade(symbol)` function that emits type `0` messages. Trades fire at ~20% of the ticker rate — i.e., roughly 2 per second at default settings.

- [ ] **Step 1: Add trade generation to simulator**

In `simulator/server.js`, after the `tick()` function definition and before the burst engine section, add:

```js
const TRADE_EXCHANGES = ["Coinbase", "Kraken", "Bitstamp", "Gemini"];

// Maps simulator symbol names to their base currency (mirrors symbols.ts)
const SYMBOL_FROM = {
  BTCUSDT: "BTC", ETHUSDT: "ETH", BNBUSDT: "BNB", SOLUSDT: "SOL",
  XRPUSDT: "XRP", ADAUSDT: "ADA", DOGEUSDT: "DOGE", AVAXUSDT: "AVAX",
  DOTUSDT: "DOT", LINKUSDT: "LINK",
};

function randomTrade(symbol) {
  const s = state[symbol];
  const side = Math.random() > 0.5 ? "buy" : "sell";
  const flags = side === "buy" ? 2 : 1;
  const slippage = s.price * 0.001 * (Math.random() - 0.5);
  const price = Math.max(0.0001, s.price + slippage);
  const quantity = rand(0.0001, 2);

  return {
    type: "trade",
    TYPE: "0",
    MARKET: TRADE_EXCHANGES[randInt(0, TRADE_EXCHANGES.length)],
    FROMSYMBOL: SYMBOL_FROM[symbol] ?? symbol,
    TOSYMBOL: "USD",
    FLAGS: flags,
    PRICE: +price.toFixed(6),
    QUANTITY: +quantity.toFixed(6),
    TOTAL: +(price * quantity).toFixed(6),
    ID: `sim-${Date.now()}-${randInt(0, 99999)}`,
    TIMESTAMP: Math.floor(Date.now() / 1000),
  };
}
```

Then inside the `loop()` function in `startLoop`, after the existing broadcast of ticker data, add trade broadcasts at ~20% probability:

Find this block inside `loop()`:
```js
    for (let i = 0; i < count; i++) {
      const symbol = symbols[randInt(0, symbols.length)];
      const payload = tick(symbol);
      broadcast(wss, payload);
      messagesSent++;
    }
```

Replace it with:
```js
    for (let i = 0; i < count; i++) {
      const symbol = symbols[randInt(0, symbols.length)];
      const payload = tick(symbol);
      broadcast(wss, payload);
      messagesSent++;

      // Emit a trade alongside ~20% of ticker updates
      if (Math.random() < 0.2) {
        broadcast(wss, randomTrade(symbol));
      }
    }
```

- [ ] **Step 2: Verify simulator starts cleanly**

```bash
cd /Users/jonathanfm/Documents/personal/live-market
node simulator/server.js --rate=5 --symbols=3 &
sleep 2
kill %1
```

Expected: starts without errors, shows the usual startup banner.

- [ ] **Step 3: Commit**

```bash
cd /Users/jonathanfm/Documents/personal/live-market
git add simulator/server.js
git commit -m "feat: add trade message simulation to dev server"
```

---

## Task 5: TradeFeed Component

**Files:**
- Create: `src/components/trade-feed.tsx`

The component:
- Subscribes to `useTradeStore(s => s.trades[symbol])`
- Shows up to 50 trades in a scrolling list
- Each row: relative time, exchange (abbreviated to 2 chars for space), price, quantity, side indicator
- Green for buy, red for sell, zinc for unknown
- Auto-scrolls to top on new trades (newest at top)
- No re-renders from unrelated symbols

- [ ] **Step 1: Create the component**

Create `/Users/jonathanfm/Documents/personal/live-market/src/components/trade-feed.tsx`:

```tsx
"use client";

import { useEffect, useRef } from "react";
import { useTradeStore, type Trade } from "@/store/trades";

type Props = { symbol: string };

function formatTime(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatQty(n: number): string {
  if (n >= 1) return n.toFixed(3);
  if (n >= 0.001) return n.toFixed(5);
  return n.toExponential(2);
}

function TradeRow({ trade }: { trade: Trade }) {
  const isBuy  = trade.side === "buy";
  const isSell = trade.side === "sell";
  const sideColor = isBuy ? "text-green-400" : isSell ? "text-red-400" : "text-zinc-500";
  const sideLabel = isBuy ? "B" : isSell ? "S" : "?";

  return (
    <div className="grid grid-cols-[1rem_1fr_1fr_auto] gap-x-2 py-1 border-b border-zinc-900 text-xs tabular-nums items-center">
      <span className={`font-bold ${sideColor}`}>{sideLabel}</span>
      <span className="text-zinc-100">{trade.price.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
      <span className="text-zinc-400">{formatQty(trade.quantity)}</span>
      <span className="text-zinc-600">{formatTime(trade.timestamp)}</span>
    </div>
  );
}

export function TradeFeed({ symbol }: Props) {
  const trades   = useTradeStore((s) => s.trades[symbol] ?? []);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Scroll to top whenever new trades arrive (newest is at top of list)
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [trades]);

  return (
    <div className="flex flex-col min-h-0 flex-1">
      {/* Header */}
      <div className="grid grid-cols-[1rem_1fr_1fr_auto] gap-x-2 pb-1 mb-1 border-b border-zinc-800 text-zinc-600 text-xs uppercase tracking-wider">
        <span />
        <span>Price</span>
        <span>Qty</span>
        <span>Time</span>
      </div>

      {/* Trade list */}
      <div ref={scrollRef} className="overflow-y-auto flex-1">
        {trades.length === 0 ? (
          <p className="text-zinc-700 text-xs py-4 text-center">Waiting for trades…</p>
        ) : (
          trades.slice(0, 50).map((t) => <TradeRow key={t.id} trade={t} />)
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify build passes**

```bash
cd /Users/jonathanfm/Documents/personal/live-market && npm run build
```

- [ ] **Step 3: Commit**

```bash
cd /Users/jonathanfm/Documents/personal/live-market
git add src/components/trade-feed.tsx
git commit -m "feat: add TradeFeed scrolling component"
```

---

## Task 6: Wire TradeFeed into Ticker Detail Page

**Files:**
- Modify: `src/app/ticker/[symbol]/page.tsx`

The right column currently contains just `<TickerSidebar>`. Split it vertically: sidebar on top, trade feed below.

- [ ] **Step 1: Update the page**

Replace the full contents of `/Users/jonathanfm/Documents/personal/live-market/src/app/ticker/[symbol]/page.tsx`:

```tsx
import Link from "next/link";
import { TickerChart } from "@/components/ticker-chart";
import { TickerSidebar } from "@/components/ticker-sidebar";
import { TradeFeed } from "@/components/trade-feed";

type Props = { params: Promise<{ symbol: string }> };

export default async function TickerPage({ params }: Props) {
  const { symbol } = await params;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-6 font-mono">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/"
          className="text-zinc-500 hover:text-zinc-300 transition-colors text-sm"
        >
          ← Market
        </Link>
        <span className="text-zinc-700">/</span>
        <span className="text-zinc-300 text-sm">{symbol}</span>
      </div>

      {/* Chart + Right column */}
      <div className="flex gap-6 flex-1 min-h-0">
        {/* Chart */}
        <div className="flex-1 min-h-[500px]">
          <TickerChart symbol={symbol} />
        </div>

        {/* Right column: sidebar + trade feed */}
        <div className="w-64 shrink-0 flex flex-col gap-6 min-h-0">
          <TickerSidebar symbol={symbol} />
          <div className="flex flex-col flex-1 min-h-0">
            <p className="text-zinc-600 text-xs uppercase tracking-wider mb-2">Live Trades</p>
            <TradeFeed symbol={symbol} />
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify build passes**

```bash
cd /Users/jonathanfm/Documents/personal/live-market && npm run build
```

Expected output includes `/ticker/[symbol]` route listed as dynamic (`ƒ`).

- [ ] **Step 3: Commit**

```bash
cd /Users/jonathanfm/Documents/personal/live-market
git add src/app/ticker/\[symbol\]/page.tsx
git commit -m "feat: add live trade feed to ticker detail page"
```

---

## Final Verification

- [ ] Confirm `npm run build` exits 0 with no TypeScript errors
- [ ] Start dev server (`npm run dev`) and simulator (`npm run simulate`)
- [ ] Open http://localhost:3000, click any symbol row
- [ ] Confirm the right column shows both the sidebar info and a "Live Trades" section
- [ ] With the CoinDesk live key active: trades should start appearing within a few seconds of the page loading (type `0` messages come less frequently than type `5`)
- [ ] With the simulator (`useMarketSocket` instead of `useCoinDeskSocket`): trades should appear immediately since the simulator emits them at 20% of ticker rate
