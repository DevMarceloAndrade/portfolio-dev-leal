"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BOOT_DONE_EVENT } from "./boot-constants";
import styles from "./hero.module.css";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>/\\[]{}";


/**
 * Nome com efeito decode. O servidor renderiza o texto final (LCP e leitores
 * de tela); no cliente, cada letra embaralha e se resolve da esquerda para a
 * direita. Cada glifo fica sobre a letra real invisível, então nada reflui.
 */
export function ScrambleName({ text }: { text: string }) {
  const chars = Array.from(text);
  const [display, setDisplay] = useState<(string | null)[]>(() => chars.map(() => null));
  const rafRef = useRef(0);

  const run = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    const letters = Array.from(text);
    const startAt = performance.now();
    const per = 55;
    const settle = 380;
    const tick = (now: number) => {
      const t = now - startAt;
      let pending = false;
      const next = letters.map((ch, i) => {
        if (ch === " ") return null;
        const doneAt = settle + i * per;
        if (t >= doneAt) return null;
        pending = true;
        if (t < i * 18) return GLYPHS[(i * 7) % GLYPHS.length];
        return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      });
      setDisplay(next);
      if (pending) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [text]);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // No celular o nome pinta limpo (LCP); o embaralhamento fica para o toque.
    if (matchMedia("(pointer: coarse), (max-width: 767px)").matches) return;
    // Se o boot está tocando, espera ele terminar; senão começa já.
    const booting = document.getElementById("boot-on");
    if (booting) {
      const onDone = () => run();
      window.addEventListener(BOOT_DONE_EVENT, onDone, { once: true });
      return () => {
        window.removeEventListener(BOOT_DONE_EVENT, onDone);
        cancelAnimationFrame(rafRef.current);
      };
    }
    run();
    return () => cancelAnimationFrame(rafRef.current);
  }, [run]);

  const onEnter = () => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) run();
  };

  return (
    <span className={styles.scramble} onPointerEnter={onEnter}>
      {chars.map((ch, i) =>
        ch === " " ? (
          <span key={i}> </span>
        ) : (
          <span key={i} className={styles.glyphCell} data-scrambling={display[i] ? "" : undefined}>
            <span className={display[i] ? styles.glyphHidden : undefined}>{ch}</span>
            {/* Glifo por CSS (::after com attr): conteúdo gerado não vira candidato a LCP. */}
            {display[i] ? <span className={styles.glyph} data-g={display[i]} aria-hidden="true" /> : null}
          </span>
        ),
      )}
    </span>
  );
}
