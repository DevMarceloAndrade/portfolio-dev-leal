"use client";

import { useEffect, useRef, useState } from "react";

type CaseTocProps = {
  label: string;
  progressLabel: string;
  items: { id: string; label: string }[];
  /** Id do elemento cujo percurso define o progresso (o corpo do estudo). */
  targetId: string;
};

/**
 * Sumário lateral fixo do estudo: seção ativa destacada, seções lidas
 * marcadas e uma barra vertical de progresso com o gradiente-assinatura.
 * Sem JS, é uma lista de âncoras comum.
 */
export function CaseToc({ label, progressLabel, items, targetId }: CaseTocProps) {
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  // Só aparece quando o corpo do estudo chega perto do topo (não flutua sobre o cabeçalho).
  const [shown, setShown] = useState(false);
  const frame = useRef(0);

  useEffect(() => {
    const update = () => {
      const target = document.getElementById(targetId);
      if (!target) return;
      const r = target.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = r.height - vh * 0.6;
      const done = Math.min(1, Math.max(0, (vh * 0.4 - r.top) / Math.max(1, total)));
      setProgress(done);
      setShown(r.top < vh * 0.45);
      const line = vh * 0.35;
      let idx = 0;
      items.forEach((item, i) => {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= line) idx = i;
      });
      setActive(idx);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items, targetId]);

  const pct = Math.round(progress * 100);

  return (
    <nav
      aria-label={label}
      className={`sticky top-[calc(var(--header-h)+2rem)] transition-[opacity,translate] duration-500 ${shown ? "opacity-100" : "-translate-y-2 opacity-0 focus-within:translate-y-0 focus-within:opacity-100"}`}
    >
      <div className="flex items-baseline justify-between">
        <p className="label-mono">{label}</p>
        <p className="font-mono text-label text-lime tabular" aria-hidden="true">
          {String(pct).padStart(3, " ")}%
        </p>
      </div>
      <div
        className="relative mt-4 pl-5"
        role="progressbar"
        aria-label={progressLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <span aria-hidden="true" className="absolute top-1 bottom-1 left-0 w-px bg-border-strong" />
        <span
          aria-hidden="true"
          className="absolute top-1 left-0 w-px origin-top bg-[linear-gradient(var(--violet),var(--cyan),var(--lime))] shadow-[0_0_10px_var(--cyan)] transition-[height] duration-150"
          style={{ height: `calc((100% - 0.5rem) * ${progress})` }}
        />
        <ol className="space-y-1">
          {items.map((item, i) => {
            const state = i === active ? "active" : i < active ? "done" : "todo";
            return (
              <li key={item.id} className="relative">
                <span
                  aria-hidden="true"
                  className={`absolute top-[0.7em] -left-5 size-[7px] -translate-x-[3px] rounded-full border transition-all duration-300 ${
                    state === "active"
                      ? "scale-125 border-lime bg-lime shadow-glow-lime"
                      : state === "done"
                        ? "border-cyan bg-cyan"
                        : "border-border-strong bg-bg"
                  }`}
                />
                <a
                  href={`#${item.id}`}
                  aria-current={state === "active" ? "location" : undefined}
                  className={`group flex gap-3 rounded-md py-1 text-small transition-colors duration-200 ${
                    state === "active" ? "text-text" : "text-text-3 hover:text-text-2"
                  }`}
                >
                  <span className={`font-mono text-label tabular pt-[0.2em] ${state === "active" ? "text-cyan" : ""}`}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="transition-transform duration-200 group-hover:translate-x-0.5">{item.label}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
