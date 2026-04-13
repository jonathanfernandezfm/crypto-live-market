#!/usr/bin/env node

/**
 * Crypto market WebSocket simulator.
 *
 * Usage:
 *   node simulator/server.js [options]
 *
 * Options:
 *   --port=<n>        WebSocket port (default: 8080)
 *   --rate=<n>        Messages per second across all symbols (default: 10)
 *   --symbols=<n>     Number of symbols to simulate (default: 10)
 *   --volatility=<n>  Price movement factor 0.0–1.0 (default: 0.02)
 *   --burst           Enable random burst mode (spikes in message rate)
 *
 * Examples:
 *   node simulator/server.js --rate=5 --symbols=5
 *   node simulator/server.js --rate=200 --symbols=20 --burst
 */

const { WebSocketServer } = require("ws");

// --- Parse CLI args --------------------------------------------------------

function arg(name, fallback) {
  const found = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (!found) return fallback;
  const val = found.split("=")[1];
  return isNaN(Number(val)) ? val : Number(val);
}

const PORT = arg("port", 8765);
const BASE_RATE = arg("rate", 10);       // messages/sec total
const NUM_SYMBOLS = arg("symbols", 10);
const VOLATILITY = arg("volatility", 0.02);
const BURST_MODE = process.argv.includes("--burst");

// --- Symbol universe -------------------------------------------------------

const ALL_SYMBOLS = [
  "BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT",
  "ADAUSDT", "DOGEUSDT", "AVAXUSDT", "DOTUSDT", "LINKUSDT",
];

const BASE_PRICES = {
  BTCUSDT: 70833, ETHUSDT: 2184,  BNBUSDT: 597,  SOLUSDT: 81,   XRPUSDT: 1.32,
  ADAUSDT: 0.238, DOGEUSDT: 0.091, AVAXUSDT: 9.03, DOTUSDT: 1.16, LINKUSDT: 8.71,
};

// --- State -----------------------------------------------------------------

const symbols = ALL_SYMBOLS.slice(0, Math.min(NUM_SYMBOLS, ALL_SYMBOLS.length));

const state = Object.fromEntries(
  symbols.map((s) => {
    const base = BASE_PRICES[s] ?? 1;
    return [s, { price: base, open: base, high: base, low: base, volume: 0 }];
  })
);

// --- Helpers ---------------------------------------------------------------

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function randInt(min, max) {
  return Math.floor(rand(min, max));
}

function tick(symbol) {
  const s = state[symbol];
  const move = s.price * VOLATILITY * (Math.random() - 0.5);
  s.price = Math.max(0.0001, s.price + move);
  s.high = Math.max(s.high, s.price);
  s.low = Math.min(s.low, s.price);
  s.volume += rand(0.01, 50);

  const changeAbs = s.price - s.open;
  const changePct = (changeAbs / s.open) * 100;

  return {
    type: "ticker",
    symbol,
    price: +s.price.toFixed(6),
    open: +s.open.toFixed(6),
    high: +s.high.toFixed(6),
    low: +s.low.toFixed(6),
    change: +changeAbs.toFixed(6),
    changePct: +changePct.toFixed(4),
    volume: +s.volume.toFixed(4),
    timestamp: Date.now(),
  };
}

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

function broadcast(wss, payload) {
  const data = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === 1 /* OPEN */) {
      client.send(data);
    }
  }
}

// --- Burst engine ----------------------------------------------------------

let currentRate = BASE_RATE;
let burstTimer = null;

function scheduleBurst(wss) {
  if (!BURST_MODE) return;
  const delay = randInt(5000, 20000); // burst every 5–20s
  burstTimer = setTimeout(() => {
    const multiplier = randInt(5, 30);
    currentRate = BASE_RATE * multiplier;
    console.log(`[burst] rate spike → ${currentRate} msg/s for 3s`);
    broadcast(wss, { type: "meta", event: "burst_start", rate: currentRate });

    setTimeout(() => {
      currentRate = BASE_RATE;
      console.log(`[burst] rate back to ${currentRate} msg/s`);
      broadcast(wss, { type: "meta", event: "burst_end", rate: currentRate });
      scheduleBurst(wss);
    }, 3000);
  }, delay);
}

// --- Main loop -------------------------------------------------------------

function startLoop(wss) {
  let lastTime = Date.now();
  let messagesSent = 0;

  function loop() {
    const now = Date.now();
    const elapsed = (now - lastTime) / 1000;
    lastTime = now;

    const count = Math.max(1, Math.round(currentRate * elapsed));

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

    // Log stats every 5 seconds
    if (messagesSent % Math.max(1, Math.round(currentRate * 5)) < count) {
      console.log(
        `[stats] clients=${wss.clients.size}  rate=${currentRate}/s  msgs=${messagesSent}`
      );
    }

    // Schedule next tick — aim for ~60fps loop, rate is controlled by count
    setTimeout(loop, 16);
  }

  loop();
}

// --- Server ----------------------------------------------------------------

const wss = new WebSocketServer({ port: PORT });

wss.on("listening", () => {
  console.log(`\nCrypto WS Simulator`);
  console.log(`  port       : ${PORT}`);
  console.log(`  symbols    : ${symbols.join(", ")}`);
  console.log(`  base rate  : ${BASE_RATE} msg/s`);
  console.log(`  volatility : ${VOLATILITY}`);
  console.log(`  burst mode : ${BURST_MODE ? "ON" : "OFF"}`);
  console.log(`\nWaiting for connections on ws://localhost:${PORT}\n`);

  startLoop(wss);
  scheduleBurst(wss);
});

wss.on("connection", (ws, req) => {
  console.log(`[conn] client connected (total: ${wss.clients.size})`);

  // Send initial snapshot of all symbols
  for (const symbol of symbols) {
    ws.send(JSON.stringify(tick(symbol)));
  }

  // Send server config so the client knows what to expect
  ws.send(
    JSON.stringify({
      type: "meta",
      event: "connected",
      symbols,
      rate: currentRate,
      burstMode: BURST_MODE,
    })
  );

  ws.on("message", (data) => {
    try {
      const msg = JSON.parse(data);
      if (msg.type === "ping") {
        ws.send(JSON.stringify({ type: "pong", ts: msg.ts }));
      }
    } catch {}
  });

  ws.on("close", () => {
    console.log(`[conn] client disconnected (total: ${wss.clients.size})`);
  });

  ws.on("error", (err) => {
    console.error(`[conn] error:`, err.message);
  });
});

wss.on("error", (err) => {
  console.error(`[server] error:`, err.message);
  process.exit(1);
});

process.on("SIGINT", () => {
  console.log("\nShutting down...");
  clearTimeout(burstTimer);
  wss.close(() => process.exit(0));
});
