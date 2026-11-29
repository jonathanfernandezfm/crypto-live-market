# Crypto Live Market

![Web application](https://img.shields.io/badge/Web_application-1f6feb?style=flat-square)
![2026](https://img.shields.io/badge/2026-6e7781?style=flat-square)

A real-time crypto market dashboard built to practice WebSocket streaming and UI performance. It shows live prices, a price chart and a feed of individual trades for ten symbols.

## What it does

- Lists live prices for each symbol in a table that updates as messages arrive.
- Opens a detail page per symbol with a price chart seeded with the last 24 hours of minute candles.
- Shows a live feed of individual trades next to the chart.
- Displays a message counter and a data age indicator that turns green, yellow or red as delay grows.
- Lets you resize the side panel by dragging on desktop, and stacks the layout on small screens.
- Includes a local WebSocket simulator with adjustable message rate, symbol count and bursts, for stress testing.

## How it was built

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4, shadcn and Base UI components |
| State | Zustand stores for tickers and trades |
| Charts | Lightweight Charts |
| Live data | CoinDesk WebSocket (prices), Binance public stream (trades), CryptoCompare (history) |
| Connections | `reconnecting-websocket` |

All data connections mount once in a `MarketProvider` at the root, so they stay open when you move between pages. Trade messages are batched in 150 ms windows before they reach the store, which keeps the UI responsive at high message rates.

```
src/app/          pages and ticker detail route
src/components/   feed, chart, sidebar, indicators
src/hooks/        WebSocket and history hooks
src/lib/          message parsers and symbol list
src/store/        Zustand market and trade stores
simulator/        fake WebSocket market server
```

## Run it locally

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_COINDESK_API_KEY`. Then open http://localhost:3000.

To run the simulator:

```bash
npm run simulate
```

Variants are available as `simulate:low`, `simulate:high` and `simulate:burst`.
