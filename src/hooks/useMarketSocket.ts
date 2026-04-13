"use client";

import { useEffect } from "react";
import { useMarketStore } from "@/store/market";
import type { Ticker } from "@/store/market";

const WS_URL = "ws://localhost:8765";
const PING_INTERVAL_MS = 2000;

export function useMarketSocket() {
  const setConnected = useMarketStore((s) => s.setConnected);
  const applyTicker = useMarketStore((s) => s.applyTicker);
  const setLatency = useMarketStore((s) => s.setLatency);

  useEffect(() => {
    let ws: WebSocket;
    let reconnectTimer: ReturnType<typeof setTimeout>;
    let pingTimer: ReturnType<typeof setInterval>;

    function connect() {
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        setConnected(true);
        pingTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping", ts: Date.now() }));
          }
        }, PING_INTERVAL_MS);
      };

      ws.onclose = () => {
        setConnected(false);
        clearInterval(pingTimer);
        reconnectTimer = setTimeout(connect, 2000);
      };

      ws.onerror = () => ws.close();

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === "ticker") {
          applyTicker(msg as Ticker);
        } else if (msg.type === "pong") {
          setLatency(Date.now() - msg.ts);
        }
      };
    }

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      clearInterval(pingTimer);
      ws?.close();
    };
  }, [setConnected, applyTicker, setLatency]);
}
