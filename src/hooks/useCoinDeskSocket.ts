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
