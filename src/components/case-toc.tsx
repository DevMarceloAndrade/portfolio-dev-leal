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
  // Só aparece quando o corpo do estudo chega perto do topo (não flutua sobre o cabeçalho).
  const [shown, setShown] = useState(false);
  const frame = useRef(0);
  const barRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLParagraphElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    /* A rolagem não lê layout: as posições (no documento) são medidas uma vez e de novo só
       quando algo muda de tamanho. Por quadro, só scrollY e escritas baratas: a barra anda
       por transform (compositor) e o percentual troca o texto só quando o número muda. */
    let top = 0;
    let height = 1;
    let marks: number[] = [];
    let lastPct = -1;
    const measure = () => {
      const target = document.getElementById(targetId);
      if (!target) return;
      const y = window.scrollY;
      const r = target.getBoundingClientRect();
      top = r.top + y;
      height = r.height;
      marks = items.map((item) => {
        const el = document.getElementById(item.id);
        return el ? el.getBoundingClientRect().top + y : Infinity;
      });
    };
    const update = () => {
      const y = window.scrollY;
      const vh = window.innerHeight;
      const rTop = top - y;
      const total = height - vh * 0.6;
      const done = Math.min(1, Math.max(0, (vh * 0.4 - rTop) / Math.max(1, total)));
      const pct = Math.round(done * 100);
      if (barRef.current) barRef.current.style.transform = `scaleY(${done})`;
      if (pct !== lastPct) {
        lastPct = pct;
        if (pctRef.current) pctRef.current.textContent = `${String(pct).padStart(3, " ")}%`;
        meterRef.current?.setAttribute("aria-valuenow", String(pct));
      }
      setShown(rTop < vh * 0.45);
      const line = y + vh * 0.35;
      let idx = 0;
      marks.forEach((m, i) => {
        if (m <= line) idx = i;
      });
      setActive(idx);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(update);
    };
    const remeasure = () => {
      measure();
      onScroll();
    };
    /* Primeira medida fora do commit do React: o ResizeObserver chama remeasure logo depois
       do layout (sem layout forçado no load); sem RO, no quadro seguinte. */
    // Imagens, vídeos e fontes mudam a altura do corpo depois da carga.
    const target = document.getElementById(targetId);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(remeasure) : null;
    if (target && ro) ro.observe(target);
    else frame.current = requestAnimationFrame(remeasure);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", remeasure);
    return () => {
      cancelAnimationFrame(frame.current);
      ro?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", remeasure);
    };
  }, [items, targetId]);

  /* Sem transição de cor/sombra nos marcadores e links: a troca de seção ativa acontece no
     meio da rolagem, e animar pintura no sumário fixo custava quadros longos ali. Só a
     escala do marcador ativo anima (compositor). */
  return (
    <nav
      aria-label={label}
      className={`sticky top-[calc(var(--header-h)+2rem)] [contain:layout_style] transition-[opacity,translate] duration-500 ${shown ? "opacity-100" : "-translate-y-2 opacity-0 focus-within:translate-y-0 focus-within:opacity-100"}`}
    >
      <div className="flex items-baseline justify-between">
        <p className="label-mono">{label}</p>
        <p ref={pctRef} className="font-mono text-label text-lime tabular" aria-hidden="true">
          {"  0%"}
        </p>
      </div>
      <div
        ref={meterRef}
        className="relative mt-4 pl-5"
        role="progressbar"
        aria-label={progressLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
      >
        <span aria-hidden="true" className="absolute top-1 bottom-1 left-0 w-px bg-border-strong" />
        <span
          ref={barRef}
          aria-hidden="true"
          className="absolute top-1 bottom-1 left-0 w-px origin-top bg-[linear-gradient(var(--violet),var(--cyan),var(--lime))] shadow-[0_0_10px_var(--cyan)] will-change-transform"
          style={{ transform: "scaleY(0)" }}
        />
        <ol className="space-y-1">
          {items.map((item, i) => {
            const state = i === active ? "active" : i < active ? "done" : "todo";
            return (
              <li key={item.id} className="relative">
                <span
                  aria-hidden="true"
                  className={`absolute top-[0.7em] -left-5 size-[7px] -translate-x-[3px] rounded-full border transition-transform duration-300 ${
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
                  className={`group flex gap-3 rounded-md py-1 text-small ${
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
