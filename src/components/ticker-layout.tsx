"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TickerChart } from "./ticker-chart";
import { TickerSidebar } from "./ticker-sidebar";
import { TradeFeed } from "./trade-feed";

const MIN_SIDEBAR_WIDTH = 220;
const MAX_SIDEBAR_WIDTH = 640;
const DEFAULT_SIDEBAR_WIDTH = 300;
const DESKTOP_BREAKPOINT = 1024; // px — matches Tailwind's `lg`

type Props = { symbol: string };

export function TickerLayout({ symbol }: Props) {
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [isDesktop, setIsDesktop] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // Track whether we're in desktop layout
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`);
    setIsDesktop(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const onDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;

    const onMouseMove = (ev: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return;
      const right = containerRef.current.getBoundingClientRect().right;
      const newWidth = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, right - ev.clientX));
      setSidebarWidth(newWidth);
    };

    const onMouseUp = () => {
      isDragging.current = false;
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }, []);

  return (
    <div
      ref={containerRef}
      className={`flex flex-1 min-h-0 gap-0 ${isDesktop ? "flex-row" : "flex-col gap-4"}`}
    >
      {/* Chart — fills remaining space */}
      <div className={`flex-1 min-w-0 ${isDesktop ? "min-h-0" : "min-h-[340px]"}`}>
        <TickerChart symbol={symbol} />
      </div>

      {/* Drag handle — desktop only */}
      {isDesktop && (
        <div
          onMouseDown={onDragStart}
          title="Drag to resize"
          className="w-3 shrink-0 flex items-center justify-center cursor-col-resize group"
        >
          <div className="w-px h-full bg-zinc-800 group-hover:bg-zinc-500 transition-colors" />
        </div>
      )}

      {/* Right panel */}
      <div
        className="shrink-0 flex flex-col gap-4 min-h-0 overflow-hidden"
        style={isDesktop ? { width: sidebarWidth } : undefined}
      >
        <TickerSidebar symbol={symbol} />
        <div className="flex flex-col flex-1 min-h-0">
          <p className="text-zinc-600 text-xs uppercase tracking-wider mb-2">Live Trades</p>
          <TradeFeed symbol={symbol} />
        </div>
      </div>
    </div>
  );
}
