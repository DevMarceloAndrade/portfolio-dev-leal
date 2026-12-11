"use client";

import { useInView } from "@/components/fx/use-in-view";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/components/fx";
import { AGENT_FOCUS_EVENT, agentKey, type AgentFocusDetail } from "./agent-rail";
import { AutoToggle } from "@/components/showcase/auto-toggle";
import styles from "./method.module.css";

type Step = { number: string; title: string; rule: string; agents?: string[] };

type Props = {
  steps: Step[];
  /** Conteúdo de cada passo, renderizado no servidor. */
  panels: ReactNode[];
  /** Nome do grupo de abas (leitor de tela). */
  label: string;
  stepOf: string;
  pauseLabel: string;
  playLabel: string;
  /** Texto para leitor de tela no passo aceso pelo agente escolhido na bancada. */
  agentHere: string;
};

const INTERVAL = 5200;

/**
 * Protocolo do Método: as abas são as próprias regras (número, passo e regra), em lista no
 * celular e em cinco colunas no desktop, e o painel logo abaixo traz o corpo do passo. Quem
 * passa o olho lê as cinco regras sem clicar. Avança sozinho enquanto visível, até o primeiro
 * clique. O agente escolhido na bancada (mais abaixo) só acende os passos dele: não pausa a
 * troca nem muda o painel aberto.
 */
export function Pipeline({ steps, panels, label, stepOf, pauseLabel, playLabel, agentHere }: Props) {
  const uid = useId();
  const ref = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(ref, { amount: 0.4 });
  const reduced = usePrefersReducedMotion();
  // Entrada do painel quando o passo muda: WAAPI no elemento novo, só opacity/transform. No
  // primeiro render, nada (o painel inicial já sai do servidor).
  const mounted = useRef(false);
  const reducedRef = useRef(reduced);
  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);
  useEffect(() => {
    mounted.current = true;
  }, []);
  const enter = useMemo(
    () => (el: HTMLDivElement | null) => {
      if (!el || !mounted.current || reducedRef.current) return;
      el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "translateY(0px)" }], {
        duration: 400,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      });
    },
    [],
  );
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  /** Agente escolhido na bancada: os passos dele ganham um ponto ciano. */
  const [agent, setAgent] = useState<AgentFocusDetail>(null);
  const n = steps.length;

  useEffect(() => {
    const on = (e: Event) => setAgent((e as CustomEvent<AgentFocusDetail>).detail ?? null);
    window.addEventListener(AGENT_FOCUS_EVENT, on);
    return () => window.removeEventListener(AGENT_FOCUS_EVENT, on);
  }, []);

  const playing = auto && inView && !reduced;

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % n), INTERVAL);
    return () => window.clearTimeout(t);
  }, [playing, active, n]);

  function select(i: number) {
    setAuto(false);
    setActive(i);
  }

  // Lista no celular, colunas no desktop: as quatro setas movem entre as regras.
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const dir =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    let next = -1;
    if (dir) next = (active + dir + n) % n;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    select(next);
    tabs.current[next]?.focus();
  }

  return (
    <div ref={ref}>
      <div role="tablist" aria-label={label} className={styles.rules} onKeyDown={onKey}>
        {steps.map((s, i) => {
          const lit = !!agent && !!s.agents?.some((a) => agentKey(a) === agent.id);
          return (
            <button
              key={s.number}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${i}`}
              aria-selected={i === active}
              aria-controls={`${uid}-panel-${i}`}
              tabIndex={i === active ? 0 : -1}
              data-done={i < active || undefined}
              data-agent={lit || undefined}
              onClick={() => select(i)}
              className={styles.rule}
            >
              <span className={styles.ruleNum} aria-hidden="true">
                {s.number.padStart(2, "0")}
              </span>
              <span className="min-w-0">
                <span className={styles.ruleTitle}>{s.title}</span>
                <span className={styles.ruleText}>{s.rule}</span>
              </span>
              {lit ? <span className="sr-only"> {agentHere}</span> : null}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="whitespace-nowrap font-mono text-[0.75rem] text-text-3 tabular" aria-hidden="true">
          {stepOf.replace("{n}", String(active + 1)).replace("{total}", String(n))}
        </p>
        {reduced ? null : (
          <AutoToggle paused={!auto} pauseLabel={pauseLabel} playLabel={playLabel} onClick={() => setAuto((a) => !a)} />
        )}
      </div>

      <div className="mt-5">
        {panels.map((panel, i) => (
          <div
            key={steps[i].number}
            role="tabpanel"
            id={`${uid}-panel-${i}`}
            aria-labelledby={`${uid}-tab-${i}`}
            hidden={i !== active}
            tabIndex={0}
            className="focus-visible:outline-none"
          >
            {i === active ? (
              <div key={i} ref={enter}>
                {panel}
              </div>
            ) : (
              <div>{panel}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
