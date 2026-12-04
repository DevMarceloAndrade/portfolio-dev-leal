"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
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
  /** Último embaralhamento, o atraso de "parar sobre" e quando o hero saiu do modo foco. */
  const lastRunRef = useRef(0);
  const dwellRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const focusOffAtRef = useRef(0);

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

  const selfRef = useRef<HTMLSpanElement>(null);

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
    lastRunRef.current = performance.now();
    run();
    return () => cancelAnimationFrame(rafRef.current);
  }, [run]);

  // Replay pelo ponteiro, com critério: o grafo arrastável passa por trás do nome, então o
  // cursor o atravessa o tempo todo. Só repete com o ponteiro parado ≥150 ms sobre o nome,
  // no máximo a cada 5 s, sem arrasto em curso e fora dos 600 ms depois de o hero sair do
  // modo foco (fechar o terminal com o mouse sobre o título não embaralha o nome).
  useEffect(() => {
    const section = selfRef.current?.closest("section");
    if (!section || typeof MutationObserver === "undefined") return;
    let was = section.hasAttribute("data-focus");
    const mo = new MutationObserver(() => {
      const now = section.hasAttribute("data-focus");
      if (was && !now) focusOffAtRef.current = performance.now();
      was = now;
    });
    mo.observe(section, { attributes: true, attributeFilter: ["data-focus"] });
    return () => {
      mo.disconnect();
      clearTimeout(dwellRef.current);
    };
  }, []);

  const onEnter = (e: ReactPointerEvent) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const touch = e.pointerType === "touch";
    if (!touch && e.buttons !== 0) return;
    clearTimeout(dwellRef.current);
    const fire = () => {
      const now = performance.now();
      if (now - lastRunRef.current < 5000 || now - focusOffAtRef.current < 600) return;
      if (selfRef.current?.closest("section")?.hasAttribute("data-focus")) return;
      lastRunRef.current = now;
      run();
    };
    // No toque não há "parar sobre": o próprio toque é o pedido (vale só o intervalo de 5 s).
    if (touch) fire();
    else dwellRef.current = setTimeout(fire, 150);
  };
  const onLeave = () => clearTimeout(dwellRef.current);

  const cell = (ch: string, i: number) =>
    ch === " " ? (
      <span key={i}> </span>
    ) : (
      <span key={i} className={styles.glyphCell} data-scrambling={display[i] ? "" : undefined}>
        <span className={display[i] ? styles.glyphHidden : undefined}>{ch}</span>
        {/* Glifo por CSS (::after com attr): conteúdo gerado não vira candidato a LCP. */}
        {display[i] ? <span className={styles.glyph} data-g={display[i]} aria-hidden="true" /> : null}
      </span>
    );
  // A última palavra e o cursor-bloco não se separam na quebra ("Marcelo / Leal▮").
  const tailAt = chars.lastIndexOf(" ") + 1;

  return (
    <span ref={selfRef} className={styles.scramble} onPointerEnter={onEnter} onPointerLeave={onLeave}>
      {chars.slice(0, tailAt).map((ch, i) => cell(ch, i))}
      <span className={styles.nameTail}>
        {chars.slice(tailAt).map((ch, i) => cell(ch, tailAt + i))}
        <span className={styles.nameCaret} aria-hidden="true" />
      </span>
    </span>
  );
}
