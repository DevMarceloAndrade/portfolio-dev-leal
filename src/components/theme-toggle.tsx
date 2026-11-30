"use client";

import { useSyncExternalStore } from "react";

type Mode = "system" | "light" | "dark";

type ThemeToggleProps = {
  labels: { toggleAriaLabel: string; light: string; dark: string; system: string };
};

const EVENT = "themechange";
const order: Mode[] = ["system", "light", "dark"];

function read(): Mode {
  const t = document.documentElement.dataset.theme;
  return t === "light" || t === "dark" ? t : "system";
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/**
 * Alterna Sistema → Claro → Escuro. Grava em localStorage("theme"), que o
 * script anti-flash do layout lê antes da primeira pintura. "Sistema" apaga a
 * preferência e devolve o controle ao prefers-color-scheme.
 */
export function ThemeToggle({ labels }: ThemeToggleProps) {
  const mode = useSyncExternalStore(subscribe, read, () => "system" as Mode);
  const current = labels[mode];

  function next() {
    const target = order[(order.indexOf(mode) + 1) % order.length] ?? "system";
    const root = document.documentElement;
    try {
      if (target === "system") localStorage.removeItem("theme");
      else localStorage.setItem("theme", target);
    } catch {
      // Sem storage (modo privado): a troca vale só para esta visita.
    }
    if (target === "system") delete root.dataset.theme;
    else root.dataset.theme = target;
    window.dispatchEvent(new Event(EVENT));
  }

  return (
    <button
      type="button"
      onClick={next}
      aria-label={`${labels.toggleAriaLabel}: ${current}`}
      className="header-control"
    >
      <span aria-hidden="true" className="theme-glyph" data-mode={mode} />
      <span>{current}</span>
    </button>
  );
}
