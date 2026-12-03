"use client";

import { useState } from "react";
import styles from "./stack.module.css";

/**
 * Pausa/retoma a faixa rolante da Stack (WCAG 2.2.2): funciona no toque e no
 * teclado, não só no hover. Marca a faixa irmã anterior com data-paused.
 */
export function MarqueePause({ pause, resume, controls }: { pause: string; resume: string; controls: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <button
      type="button"
      className={`btn btn-ghost btn-sm ${styles.pause}`}
      data-paused={paused || undefined}
      aria-controls={controls}
      onClick={() => {
        const next = !paused;
        setPaused(next);
        document.getElementById(controls)?.toggleAttribute("data-paused", next);
      }}
    >
      {paused ? (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path d="M5 3.2v9.6L12.6 8z" fill="currentColor" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path d="M5 3.5v9M11 3.5v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      <span>{paused ? resume : pause}</span>
    </button>
  );
}
