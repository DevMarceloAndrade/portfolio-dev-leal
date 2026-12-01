"use client";

import { useTerminal } from "../terminal/terminal-provider";

/** CTA do hero que abre o terminal em overlay (atalho: `). */
export function HeroTerminalButton({ label, hint, className }: { label: string; hint?: string; className?: string }) {
  const { openTerminal } = useTerminal();
  return (
    <button
      type="button"
      className={className}
      onClick={() => openTerminal()}
      aria-keyshortcuts="`"
      title={hint}
      data-boot-target=""
    >
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="m3 4.5 3.5 3.5L3 11.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8.5 12h4.5" strokeLinecap="round" />
      </svg>
      {label}
    </button>
  );
}
