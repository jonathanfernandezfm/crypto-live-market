<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Project Overview

A real-time crypto market dashboard. Displays live OHLCV prices, individual trade events, and price charts for 10 symbols. Built for learning WebSocket streaming and UI performance optimization.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16.2.3, App Router, TypeScript |
| State | Zustand 5 |
| Styling | Tailwind CSS v4 |
| Charts | Lightweight Charts v5 (TradingView) |
| Price feed | CryptoCompare/CoinDesk WebSocket (`wss://streamer.cryptocompare.com/v2`) |
| Trade feed | Binance public WebSocket (`wss://stream.binance.com:9443/stream`) — no API key required |
| Historical data | CryptoCompare REST (`min-api.cryptocompare.com/data/v2/histominute`) |
| Dev simulator | `simulator/server.js` — local WebSocket on port 8765, emits tickers + trades |
| Dev tooling | react-scan for render profiling |

## Environment Variables

- `NEXT_PUBLIC_COINDESK_API_KEY` — CryptoCompare API key. Required for the price feed and historical data fetch. Without it, `useCoinDeskSocket` skips connecting.

## File Map

```
src/
├── app/
│   ├── layout.tsx                  Root layout: mounts ReactScanProvider + MarketProvider
│   ├── page.tsx                    Home: renders MarketFeed (ticker list table)
│   └── ticker/[symbol]/page.tsx   Detail page: renders TickerLayout
│
├── components/
│   ├── market-provider.tsx         Mounts all 3 data hooks once at root (persists across routes)
│   ├── market-feed.tsx             Ticker table — subscribes to symbols + connected only
│   ├── ticker-row.tsx              One row per symbol — subscribes only to tickers[symbol]
│   ├── message-counter.tsx         Isolated: subscribes only to messageCount
│   ├── latency-indicator.tsx       Isolated: color-coded data age (<1s green, <3s yellow, ≥3s red)
│   ├── ticker-layout.tsx           Resizable layout: chart left, sidebar right (drag handle on desktop, stacked on mobile)
│   ├── ticker-chart.tsx            Lightweight Charts v5 — updates via store.subscribe() bypassing React
│   ├── ticker-sidebar.tsx          OHLC + volume + data age for one symbol
│   └── trade-feed.tsx              Scrolling buy/sell trade list (max 50 rows, auto-scroll to top)
│
├── hooks/
│   ├── useCoinDeskSocket.ts        CryptoCompare WebSocket — type-5 aggregate prices only
│   ├── useBinanceTradeSocket.ts    Binance WebSocket — individual trades, 150ms batched flush
│   ├── useHistoricalData.ts        On mount: fetches 24h minute candles → seeds priceHistory
│   └── useMarketSocket.ts          Legacy simulator hook (unused in prod UI)
│
├── lib/
│   ├── coindesk/
│   │   ├── symbols.ts              SYMBOLS map, PAIR_TO_SYMBOL reverse lookup, toSubs()
│   │   ├── parser.ts               parseType5() — stateful delta merger, MSG_TYPE constants
│   │   └── trade-parser.ts         toTradeSubs(), parseTradeMsg() — unused (free tier limitation)
│   └── binance/
│       └── parser.ts               toBinanceStreams(), parseBinanceTradeMsg()
│
└── store/
    ├── market.ts                   Tickers, priceHistory (max 500 pts), connected, latencyMs
    └── trades.ts                   Trade[] per symbol (max 100 trades)

simulator/
└── server.js                       Node.js WebSocket simulator. CLI flags: --rate, --symbols, --volatility, --burst
```

## Data Flow

```
CryptoCompare WSS  →  useCoinDeskSocket  →  parseType5()  →  applyTicker()  →  useMarketStore
                                                                                     ↓
                                                                               TickerRow (price)
                                                                               TickerChart (via store.subscribe, no React render)
                                                                               TickerSidebar

CryptoCompare REST →  useHistoricalData  →  seedHistory()  →  useMarketStore.priceHistory
                                                                               ↓
                                                                               TickerChart (seeded on mount)

Binance WSS        →  useBinanceTradeSocket  →  parseBinanceTradeMsg()
                          ↓ 150ms Map buffer
                       addTrades()  →  useTradeStore
                                            ↓
                                        TradeFeed
```

## Key Patterns

**Render isolation** — Each `TickerRow` subscribes only to `tickers[symbol]`. `MessageCounter` and `LatencyIndicator` are split out so their updates don't re-render the table.

**Chart updates bypass React** — `TickerChart` calls `useMarketStore.subscribe()` directly and calls `series.update()` on the Lightweight Charts instance. Live price ticks never cause a React re-render.

**Trade batching** — Binance sends dozens of trades per second. They accumulate in a `Map<symbol, Trade[]>` inside the effect closure and are flushed to the store every 150ms via `setInterval`, keeping React re-renders to ~6–7/sec instead of per-trade.

**Stateful CryptoCompare parsing** — CryptoCompare type-5 messages are delta-encoded (only changed fields are sent). `parseType5()` maintains internal per-symbol state and merges each update before emitting a full `Ticker` object.

**Flash animation trick** — `TickerRow` alternates `animationName` between `row-flash-a` and `row-flash-b` (both identical keyframes) via a `useRef` counter. CSS only re-plays an animation when the property changes, so this forces a flash on every update with zero extra renders.

**CryptoCompare free tier limitation** — Type-0 individual trade subscriptions are silently ignored on the free API key. This is why trades come from Binance (free, no key) instead. The `trade-parser.ts` file exists but is unused in production.

**Resizable sidebar** — `TickerLayout` listens to a `matchMedia` query to detect desktop vs mobile. On desktop, a drag handle updates sidebar width via `setState` (min 220px, max 640px). On mobile, the layout stacks vertically and the handle is hidden.
