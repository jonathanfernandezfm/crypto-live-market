"use client";

import { useEffect } from "react";
import { useMarketStore } from "@/store/market";
import { toSubs } from "@/lib/coindesk/symbols";
import { parseType5, MSG_TYPE } from "@/lib/coindesk/parser";

const WS_URL = "wss://streamer.cryptocompare.com/v2";
const API_KEY = process.env.NEXT_PUBLIC_COINDESK_API_KEY ?? "";

export function useCoinDeskSocket() {
  const setConnected = useMarketStore((s) => s.setConnected);
  const applyTicker  = useMarketStore((s) => s.applyTicker);
  const setLatency   = useMarketStore((s) => s.setLatency);

  useEffect(() => {
    if (!API_KEY || API_KEY === "your_api_key_here") {
      console.warn("[CoinDesk] No API key set in NEXT_PUBLIC_COINDESK_API_KEY");
      return;
    }

    let ws: WebSocket;
    let reconnectTimer: ReturnType<typeof setTimeout>;
    const latencySamples: number[] = [];

    function connect() {
      ws = new WebSocket(`${WS_URL}?api_key=${API_KEY}`);

      ws.onopen = () => {
        console.log("[CoinDesk] Connected");
        setConnected(true);
        ws.send(JSON.stringify({ action: "SubAdd", subs: toSubs() }));
      };

      ws.onclose = () => {
        console.log("[CoinDesk] Disconnected, reconnecting in 3s…");
        setConnected(false);
        reconnectTimer = setTimeout(connect, 3000);
      };

      ws.onerror = (e) => {
        console.error("[CoinDesk] WebSocket error", e);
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

        const type = String(msg.TYPE);

        if (type === MSG_TYPE.HEARTBEAT) return;

        if (type === MSG_TYPE.TICKER) {
          const ticker = parseType5(msg);
          if (ticker) {
            applyTicker(ticker);
            if (msg.LASTUPDATE) {
              const sample = Date.now() - msg.LASTUPDATE * 1000;
              latencySamples.push(sample);
              if (latencySamples.length > 10) latencySamples.shift();
              const avg = Math.round(
                latencySamples.reduce((a: number, b: number) => a + b, 0) / latencySamples.length
              );
              setLatency(avg);
            }
          }
          return;
        }

        if (type === "500") {
          console.error("[CoinDesk] Subscription error:", msg.MESSAGE, msg.PARAMETER);
        }
      };
    }

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [setConnected, applyTicker, setLatency]);
}
