"use client";

import dynamic from "next/dynamic";

const TerminalInner = dynamic(() => import("./terminal-inner"), { ssr: false });

interface TerminalViewProps {
  cliLines: string[];
}

export function TerminalView({ cliLines }: TerminalViewProps) {
  return (
    <div className="h-full rounded-lg border border-zinc-800 bg-zinc-950 overflow-hidden">
      <TerminalInner cliLines={cliLines} />
    </div>
  );
}
