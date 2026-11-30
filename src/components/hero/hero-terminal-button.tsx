"use client";

import { useTerminal } from "../terminal/terminal-provider";

/** CTA do hero que abre o terminal em overlay (atalho: `). */
export function HeroTerminalButton({ label, className }: { label: string; className?: string }) {
  const { openTerminal } = useTerminal();
  return (
    <button type="button" className={className} onClick={() => openTerminal()} aria-keyshortcuts="`" data-boot-target="">
      <span aria-hidden="true" className="font-mono text-lime">
        &gt;_
      </span>
      {label}
      <kbd aria-hidden="true" className="ml-1 rounded border border-border-strong px-1.5 font-mono text-label text-text-3">
        `
      </kbd>
    </button>
  );
}
