"use client";

import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";

interface TerminalInnerProps {
  cliLines: string[];
}

const MAX_BUFFER = 10000;

export default function TerminalInner({ cliLines }: TerminalInnerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const writtenCountRef = useRef(0);

  useEffect(() => {
    if (!containerRef.current) return;

    const term = new Terminal({
      theme: {
        background: "#09090b",
        foreground: "#fafafa",
        cursor: "#fafafa",
        cursorAccent: "#09090b",
        selectionBackground: "#3f3f46",
        black: "#18181b",
        red: "#ef4444",
        green: "#22c55e",
        yellow: "#eab308",
        blue: "#3b82f6",
        magenta: "#a855f7",
        cyan: "#06b6d4",
        white: "#fafafa",
        brightBlack: "#71717a",
        brightRed: "#f87171",
        brightGreen: "#4ade80",
        brightYellow: "#facc15",
        brightBlue: "#60a5fa",
        brightMagenta: "#c084fc",
        brightCyan: "#22d3ee",
        brightWhite: "#ffffff",
      },
      fontFamily: "monospace",
      fontSize: 13,
      scrollback: MAX_BUFFER,
      convertEol: true,
      disableStdin: true,
      cursorBlink: false,
      cursorStyle: "underline",
    });

    term.open(containerRef.current);
    termRef.current = term;

    // Resize to fill container
    const handleResize = () => {
      if (!containerRef.current) return;
      const { clientWidth, clientHeight } = containerRef.current;
      const cellWidth = 7.8; // approximate for 13px monospace
      const cellHeight = 17;
      const cols = Math.max(20, Math.floor(clientWidth / cellWidth));
      const rows = Math.max(5, Math.floor(clientHeight / cellHeight));
      term.resize(cols, rows);
    };

    handleResize();

    const observer = new ResizeObserver(handleResize);
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      term.dispose();
      termRef.current = null;
      writtenCountRef.current = 0;
    };
  }, []);

  // Write new lines
  useEffect(() => {
    const term = termRef.current;
    if (!term) return;

    const newLines = cliLines.slice(writtenCountRef.current);
    for (const line of newLines) {
      term.writeln(line);
    }
    writtenCountRef.current = cliLines.length;
  }, [cliLines]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full p-1"
      style={{ minHeight: 200 }}
    />
  );
}
