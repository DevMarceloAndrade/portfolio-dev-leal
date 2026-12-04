"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { TerminalCareer, TerminalData } from "./terminal-data";
import { useTerminal } from "./terminal-provider";
import styles from "./terminal.module.css";

/*
 * O código do terminal sai do JS inicial (caminho do LCP no celular):
 * - overlay: chega quando a página fica ociosa, ou na hora em que alguém abre
 *   o terminal / manda um comando antes disso;
 * - inline (seção Consulta): o servidor pinta uma réplica estática da caixa
 *   (mesma altura, sem salto) e o terminal de verdade monta quando a seção se
 *   aproxima da tela.
 */
const loadTerminal = () => import("./terminal-client");
const TerminalClient = dynamic(() => loadTerminal().then((m) => m.TerminalClient), {
  ssr: false,
});

type Props = { data: TerminalData; variant: "inline" | "overlay"; className?: string };

// Cargo e trajetória chegam à parte (ver terminal-data.ts): uma busca por URL,
// compartilhada entre o overlay e o terminal inline.
const careerCache = new Map<string, Promise<TerminalCareer | null>>();
function loadCareer(url: string): Promise<TerminalCareer | null> {
  let p = careerCache.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<TerminalCareer>) : null))
      .catch(() => null);
    careerCache.set(url, p);
  }
  return p;
}

/**
 * Busca a trajetória quando `enabled` e devolve os dados completos. `ready`
 * só fica true depois da resposta (ou da falha): o terminal monta já com ela,
 * e um `timeline` vindo da paleta não cai no aviso de "carregando".
 */
function useCareer(data: TerminalData, enabled: boolean): { full: TerminalData; ready: boolean } {
  const [state, setState] = useState<{ career: TerminalCareer | null; ready: boolean }>({ career: null, ready: false });
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadCareer(data.careerUrl).then((career) => {
      if (alive) setState({ career, ready: true });
    });
    return () => {
      alive = false;
    };
  }, [data.careerUrl, enabled]);
  const full = useMemo(() => (state.career ? { ...data, career: state.career } : data), [data, state.career]);
  return { full, ready: state.ready };
}

export function TerminalLazy({ data, variant, className }: Props) {
  return variant === "overlay" ? <OverlayLazy data={data} /> : <InlineLazy data={data} className={className} />;
}

function OverlayLazy({ data }: { data: TerminalData }) {
  const { isOpen, pending } = useTerminal();
  const [idle, setIdle] = useState(false);
  const [opened, setOpened] = useState(false);

  // Na ociosidade: baixa o módulo e a trajetória (cache), sem montar a gaveta. A árvore
  // do terminal só entra no DOM quando alguém abre (ou manda um comando) e depois fica.
  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = ric(
      () => {
        void loadTerminal();
        setIdle(true);
      },
      { timeout: 5000 },
    );
    return () => cancel(id);
  }, []);

  const asked = isOpen || !!pending;
  if (asked && !opened) setOpened(true);
  const { full, ready } = useCareer(data, idle || asked || opened);
  return (opened || asked) && ready ? <TerminalClient data={full} variant="overlay" /> : null;
}

function InlineLazy({ data, className }: { data: TerminalData; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (items) => {
        if (!items.some((it) => it.isIntersecting)) return;
        io.disconnect();
        setNear(true);
      },
      { rootMargin: "1200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const { full, ready } = useCareer(data, near);
  if (near && ready) return <TerminalClient data={full} variant="inline" className={className} />;
  return (
    <div ref={ref}>
      <InlineShell data={data} className={className} />
    </div>
  );
}

/** Réplica estática do terminal inline (mesmas classes e alturas): o que aparece antes do JS dele chegar. */
function InlineShell({ data, className }: { data: TerminalData; className?: string }) {
  const s = data.strings;
  return (
    <div role="region" aria-label={s.regionLabel}>
      <div className={`${styles.frame} ${className ?? ""}`}>
        <div className={`${styles.inner} font-mono text-[13px] leading-relaxed sm:text-sm`}>
          <div className="relative z-[1] flex items-center gap-3 border-b border-border px-4 py-2.5">
            {/* Barra de título em mono, sem os três pontos de semáforo (clichê de mockup). */}
            <span className="min-w-0 flex-1 truncate text-label text-text-3">
              <span className="text-lime" aria-hidden="true">{">_ "}</span>
              {s.title}
            </span>
            <span className="hidden items-center gap-2 text-label text-text-3 sm:flex">
              <span className={styles.live} aria-hidden="true" />
              {s.status}
            </span>
          </div>
          <div className="relative z-[1] h-[24rem] overflow-hidden px-4 pt-3 sm:h-[27rem] lg:h-[47rem]">
            <div className="space-y-3 pb-2">
              <div>
                <span className="text-lime">▍ marcelo</span>
                <span className="text-text-3">@</span>
                <span className="text-cyan">leal</span>
                <span className="text-text-3">{"  ·  "}</span>
                <span className="text-violet-text">{data.profile.role}</span>
              </div>
              <div className="flex min-w-0 gap-2">
                <PromptStatic />
                <span className="min-w-0 break-all text-text">
                  {s.aliases.query[0]} {data.query.initial}
                </span>
              </div>
            </div>
          </div>
          <div className="relative z-[1] flex items-center gap-2 px-4 pb-3 pt-1">
            <PromptStatic />
            <span className="text-base sm:text-sm">&nbsp;</span>
          </div>
          <div className="relative z-[1] border-t border-border px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="label-mono mr-1">{s.suggestionsLabel}</span>
              {s.suggested.map((cmd) => (
                <span
                  key={cmd}
                  className={`${styles.chip} shrink-0 rounded-xs border border-border bg-bg-2/60 px-2 py-1 text-[12px] text-text-2`}
                >
                  {cmd}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PromptStatic() {
  return (
    <span className="shrink-0 select-none whitespace-pre" aria-hidden="true">
      <span className="text-lime">marcelo</span>
      <span className="text-text-3">@</span>
      <span className="text-cyan">leal</span>
      <span className="text-text-3">:</span>
      <span className="text-violet-text">~</span>
      <span className="text-text-2">$</span>
    </span>
  );
}
