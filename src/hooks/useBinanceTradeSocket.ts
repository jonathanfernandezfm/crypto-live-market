"use client";

import { useEffect } from "react";
import { useTradeStore, type Trade } from "@/store/trades";
import { toBinanceStreams, parseBinanceTradeMsg } from "@/lib/binance/parser";

const WS_BASE = "wss://stream.binance.com:9443/stream";
const FLUSH_INTERVAL_MS = 150;

export function useBinanceTradeSocket() {
  const addTrades = useTradeStore((s) => s.addTrades);

  useEffect(() => {
    let ws: WebSocket;
    let reconnectTimer: ReturnType<typeof setTimeout>;
    let flushTimer:     ReturnType<typeof setInterval>;

    // Buffer keyed by symbol — accumulated between 150 ms flush ticks
    const buffer = new Map<string, Trade[]>();

    function flush() {
      if (!buffer.size) return;
      buffer.forEach((trades, symbol) => {
        if (trades.length) addTrades(symbol, trades);
      });
      buffer.clear();
    }

    function connect() {
      const streams = toBinanceStreams().join("/");
      ws = new WebSocket(`${WS_BASE}?streams=${streams}`);

      ws.onopen = () => {
        console.log("[Binance] Connected");
        flushTimer = setInterval(flush, FLUSH_INTERVAL_MS);
      };

      ws.onclose = () => {
        console.log("[Binance] Disconnected, reconnecting in 3s…");
        clearInterval(flushTimer);
        buffer.clear();
        reconnectTimer = setTimeout(connect, 3000);
      };

      ws.onerror = (e) => {
        console.error("[Binance] WebSocket error", e);
        ws.close();
      };

      ws.onmessage = (event) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let msg: Record<string, any>;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        const trade = parseBinanceTradeMsg(msg);
        if (!trade) return;

        const existing = buffer.get(trade.symbol) ?? [];
        existing.push(trade);
        buffer.set(trade.symbol, existing);
      };
    }

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      clearInterval(flushTimer);
      ws?.close();
    };
  }, [addTrades]);
}
