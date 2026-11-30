"use client";

import { useTerminal } from "@/components/terminal/terminal-provider";
import { Magnetic } from "@/components/fx";

/** Botão que abre o terminal e roda um comando. */
export function RunCommandButton({ cmd, label, className }: { cmd: string; label: string; className?: string }) {
  const { runCommand } = useTerminal();
  return (
    <Magnetic strength={0.25}>
      <button
        type="button"
        onClick={() => runCommand(cmd)}
        className={
          className ??
          "group inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime/10 px-4 py-2 font-mono text-small text-lime transition-[box-shadow,background-color] duration-200 hover:bg-lime/15 hover:glow-lime"
        }
      >
        <span aria-hidden="true">$</span>
        <span>{label}</span>
        <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">
          ↵
        </span>
      </button>
    </Magnetic>
  );
}
