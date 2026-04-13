"use client";

import { useEffect, useRef } from "react";
import {
  createChart,
  ColorType,
  CrosshairMode,
  AreaSeries,
  type IChartApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { useMarketStore, type PricePoint } from "@/store/market";

type Props = { symbol: string };

export function TickerChart({ symbol }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef  = useRef<IChartApi | null>(null);
  const seriesRef = useRef<{
    update:  (p: { time: UTCTimestamp; value: number }) => void;
    setData: (d: { time: UTCTimestamp; value: number }[]) => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#71717a",
      },
      grid: {
        vertLines: { color: "rgba(39,39,42,0.6)" },
        horzLines: { color: "rgba(39,39,42,0.6)" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: "#27272a" },
      timeScale: { borderColor: "#27272a", timeVisible: true, secondsVisible: true },
      width: container.clientWidth,
      height: container.clientHeight,
    });

    const series = chart.addSeries(AreaSeries, {
      lineColor: "#22c55e",
      topColor: "rgba(34,197,94,0.12)",
      bottomColor: "rgba(34,197,94,0)",
      lineWidth: 2,
      priceLineVisible: true,
      priceLineColor: "#22c55e",
    });

    chartRef.current  = chart;
    seriesRef.current = series;

    // Seed with accumulated history
    const history = useMarketStore.getState().priceHistory[symbol] ?? [];
    if (history.length > 0) {
      series.setData(history as { time: UTCTimestamp; value: number }[]);
    }

    // Subscribe directly to store — no React re-renders needed for chart updates
    const unsub = useMarketStore.subscribe((state, prev) => {
      const history = state.priceHistory[symbol];
      const prevHistory = prev.priceHistory[symbol];
      if (history === prevHistory || !history?.length || !seriesRef.current) return;

      const prevLen = prevHistory?.length ?? 0;
      const asChartData = history as { time: UTCTimestamp; value: number }[];

      if (history.length - prevLen > 1) {
        // Bulk seed from historical fetch — replace all data
        seriesRef.current.setData(asChartData);
      } else {
        // Single live tick — append/update last point
        seriesRef.current.update(asChartData[asChartData.length - 1]);
      }
    });

    const ro = new ResizeObserver(() => {
      chart.applyOptions({
        width: container.clientWidth,
        height: container.clientHeight,
      });
    });
    ro.observe(container);

    return () => {
      unsub();
      ro.disconnect();
      chart.remove();
    };
  }, [symbol]);

  return <div ref={containerRef} className="w-full h-full" />;
}
