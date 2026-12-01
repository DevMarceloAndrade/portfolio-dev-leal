"use client";

import { useTerminal } from "@/components/terminal/terminal-provider";
import { Magnetic } from "@/components/fx";

/** Botão que abre o terminal e roda um comando. */
export function RunCommandButton({ cmd, label, className }: { cmd: string; label: string; className?: string }) {
  const { runCommand } = useTerminal();
  return (
    <Magnetic strength={0.2}>
      <button type="button" onClick={() => runCommand(cmd)} className={className ?? "btn btn-terminal btn-sm"}>
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="m3 4.5 3.5 3.5L3 11.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.5 12h4.5" strokeLinecap="round" />
        </svg>
        <span>{label}</span>
        <span aria-hidden="true" className="btn-glyph">
          ↵
        </span>
      </button>
    </Magnetic>
  );
}
