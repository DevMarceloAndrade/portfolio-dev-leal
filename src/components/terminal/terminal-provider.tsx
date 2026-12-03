"use client";

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";

/*
 * STUB da fundação — dono: agente do terminal. A API pública (TerminalContextValue
 * e useTerminal) é contrato: pode ganhar campos, mas não perder nem mudar os
 * existentes sem atualizar DESIGN-V2.md e os consumidores (header, hero, paleta).
 */

/** `pin`: id do nó clicado no grafo; a consulta o põe no topo do ranking, marcado. */
export type PendingCommand = { id: number; cmd: string; pin?: string };

export type TerminalContextValue = {
  lang: Locale;
  /** Overlay do terminal aberto. */
  isOpen: boolean;
  /** Abre o overlay; com `cmd`, já executa o comando nele. */
  openTerminal: (cmd?: string) => void;
  closeTerminal: () => void;
  toggleTerminal: () => void;
  /**
   * Executa um comando no terminal. Se nenhum terminal inline estiver
   * tratando comandos, abre o overlay. O comando fica em `pending` até um
   * <Terminal> chamar `consumeCommand(id)`.
   */
  runCommand: (cmd: string, opts?: { pin?: string }) => void;
  pending: PendingCommand | null;
  consumeCommand: (id: number) => void;
  /** Paleta de comandos (Ctrl/⌘+K). */
  isPaletteOpen: boolean;
  openPalette: () => void;
  closePalette: () => void;
  togglePalette: () => void;
};

const TerminalContext = createContext<TerminalContextValue | null>(null);

let seq = 0;

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

export function TerminalProvider({ lang, children }: { lang: Locale; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [isPaletteOpen, setPaletteOpen] = useState(false);
  const [pending, setPending] = useState<PendingCommand | null>(null);

  const openTerminal = useCallback((cmd?: string) => {
    setPaletteOpen(false);
    setOpen(true);
    if (cmd) setPending({ id: ++seq, cmd });
  }, []);
  const closeTerminal = useCallback(() => setOpen(false), []);
  const toggleTerminal = useCallback(() => setOpen((v) => !v), []);
  const runCommand = useCallback((cmd: string, opts?: { pin?: string }) => {
    setPaletteOpen(false);
    setOpen(true);
    setPending({ id: ++seq, cmd, pin: opts?.pin });
  }, []);
  const consumeCommand = useCallback((id: number) => {
    setPending((p) => (p && p.id === id ? null : p));
  }, []);
  const openPalette = useCallback(() => setPaletteOpen(true), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);
  const togglePalette = useCallback(() => setPaletteOpen((v) => !v), []);

  // Atalhos globais: ` alterna o terminal; Ctrl/⌘+K alterna a paleta; Esc fecha.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        // Transição: o render da paleta sai do handler do teclado (INP); o quadro da tecla
        // pinta já, e a montagem vem logo em seguida, sem disputar com a digitação.
        startTransition(() => setPaletteOpen((v) => !v));
        return;
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setOpen(false);
        return;
      }
      if (e.key === "`" && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target)) {
        e.preventDefault();
        startTransition(() => setOpen((v) => !v));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo<TerminalContextValue>(
    () => ({
      lang,
      isOpen,
      openTerminal,
      closeTerminal,
      toggleTerminal,
      runCommand,
      pending,
      consumeCommand,
      isPaletteOpen,
      openPalette,
      closePalette,
      togglePalette,
    }),
    [lang, isOpen, openTerminal, closeTerminal, toggleTerminal, runCommand, pending, consumeCommand, isPaletteOpen, openPalette, closePalette, togglePalette],
  );

  return <TerminalContext.Provider value={value}>{children}</TerminalContext.Provider>;
}

export function useTerminal(): TerminalContextValue {
  const ctx = useContext(TerminalContext);
  if (!ctx) throw new Error("useTerminal precisa estar dentro de <TerminalProvider>.");
  return ctx;
}
