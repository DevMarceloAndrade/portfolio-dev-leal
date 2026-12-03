"use client";

import { useInView } from "@/components/fx/use-in-view";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/components/fx";
import { AGENT_FOCUS_EVENT, agentKey, type AgentFocusDetail } from "./agent-rail";
import { Glyph } from "@/components/icons";
import styles from "./method.module.css";

type Step = { number: string; title: string; role: string; agents?: string[] };

type Props = {
  steps: Step[];
  /** Conteúdo de cada passo, renderizado no servidor. */
  panels: ReactNode[];
  label: string;
  stepOf: string;
  pauseLabel: string;
  playLabel: string;
  /** Rótulos curtos do mesmo botão, abaixo de sm. */
  pauseShort: string;
  playShort: string;
  /** Texto para leitor de tela no passo aceso pelo agente escolhido. */
  agentHere: string;
  /** Aviso quando o agente escolhido não entrou em nenhum passo ({name}). */
  agentNotHere: string;
  /** Estado próprio do painel nesse caso: uso na empresa ({company}), dica e link. */
  agentNotHereBody: string;
  agentNotHereHint: string;
  agentNotHereCta: { label: string; href: string };
};

const INTERVAL = 5200;

/**
 * Pipeline do método: nós ligados por um trilho com pulsos. Avança sozinho
 * enquanto visível (até o primeiro clique); cada nó é uma aba.
 */
export function Pipeline({
  steps,
  panels,
  label,
  stepOf,
  pauseLabel,
  playLabel,
  pauseShort,
  playShort,
  agentHere,
  agentNotHere,
  agentNotHereBody,
  agentNotHereHint,
  agentNotHereCta,
}: Props) {
  const uid = useId();
  const ref = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(ref, { amount: 0.4 });
  const reduced = usePrefersReducedMotion();
  // Entrada do painel quando a etapa (ou o agente) muda: WAAPI no elemento novo, só
  // opacity/transform. No primeiro render, nada (o painel inicial já sai do servidor).
  const mounted = useRef(false);
  const reducedRef = useRef(reduced);
  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);
  useEffect(() => {
    mounted.current = true;
  }, []);
  const enterRefs = useMemo(() => {
    const make = (dy: number, ms: number) => (el: HTMLDivElement | null) => {
      if (!el || !mounted.current || reducedRef.current) return;
      el.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: "translateY(0px)" }], {
        duration: ms,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      });
    };
    return { agent: make(12, 350), step: make(16, 450) };
  }, []);
  const enter = (dy: number, ms: number) => (dy === 12 && ms === 350 ? enterRefs.agent : enterRefs.step);
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  /** Agente escolhido na faixa de agentes: os passos dele acendem. */
  const [agent, setAgent] = useState<AgentFocusDetail>(null);
  const n = steps.length;

  useEffect(() => {
    // Escolha de quem lê: pausa a troca automática e abre o primeiro passo do agente,
    // para que o anel (passo aberto) e o brilho (passos do agente) apontem o mesmo lugar.
    const on = (e: Event) => {
      const d = (e as CustomEvent<AgentFocusDetail>).detail ?? null;
      if (!d) return;
      // Agente já marcado ao carregar: os passos dele acendem, sem pausar a troca automática
      // (a nota da bancada promete isso desde o primeiro contato).
      if (!d.user) {
        if (steps.some((s) => s.agents?.some((a) => agentKey(a) === d.id))) setAgent(d);
        return;
      }
      setAgent(d);
      setAuto(false);
      const first = steps.findIndex((s) => s.agents?.some((a) => agentKey(a) === d.id));
      if (first >= 0) setActive(first);
    };
    window.addEventListener(AGENT_FOCUS_EVENT, on);
    return () => window.removeEventListener(AGENT_FOCUS_EVENT, on);
  }, [steps]);
  const agentSteps = agent ? steps.filter((s) => s.agents?.some((a) => agentKey(a) === agent.id)).length : 0;
  const notHere = !!agent && agentSteps === 0;
  const playing = auto && inView && !reduced;

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % n), INTERVAL);
    return () => window.clearTimeout(t);
  }, [playing, active, n]);

  function select(i: number) {
    setAuto(false);
    // Escolher uma etapa com um agente de fora do Foco volta ao pipeline normal.
    if (notHere) setAgent(null);
    setActive(i);
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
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
      <div className="relative" data-dim={notHere || undefined}>
        <div className={`${styles.track} hidden sm:block`} aria-hidden="true">
          <div className={styles.fill} style={{ transform: `scaleX(${n > 1 ? active / (n - 1) : 1})` }} />
          {reduced ? null : [0, 1, 2].map((i) => <span key={i} className={styles.pulse} style={{ ["--i" as string]: i }} />)}
        </div>
        <div
          role="tablist"
          aria-label={label}
          className={`${styles.tablist} relative grid grid-cols-5 gap-1`}
          onKeyDown={onKey}
        >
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
                data-done={i < active}
                data-agent={lit || undefined}
                onClick={() => select(i)}
                className={`${styles.tab} group flex flex-col items-center gap-3 rounded-card py-1 text-center focus-visible:outline-none`}
              >
                <span className={styles.node}>
                  <span className={styles.ring} aria-hidden="true" />
                  {s.number}
                </span>
                <span
                  className={`hidden font-display text-small font-semibold sm:block ${i === active && !notHere ? "text-text" : "text-text-3 group-hover:text-text-2"}`}
                >
                  {s.title}
                </span>
                {/* Sob o nó, o papel; quando o agente escolhido na bancada entrou no passo, o nome dele. */}
                <span className={`${styles.tabAgents} hidden font-mono text-[0.6875rem] leading-tight sm:block`} aria-hidden="true">
                  {lit && agent ? agent.name : s.role}
                </span>
                {lit ? <span className="sr-only"> {agentHere}</span> : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {/* Com um agente de fora do Foco, nenhuma etapa é "a atual": o contador some (o espaço fica). */}
        <p className={`whitespace-nowrap font-mono text-[0.75rem] text-text-3 tabular ${notHere ? "invisible" : ""}`} aria-hidden="true">
          {stepOf.replace("{n}", String(active + 1)).replace("{total}", String(n))}
        </p>
        {reduced ? null : (
          <button
            type="button"
            onClick={() => {
              // Voltar à troca automática só apaga o agente que estava fora do pipeline;
              // o realce de um agente do Foco continua (a bancada segue com ele marcado).
              if (!auto && notHere) setAgent(null);
              setAuto((a) => !a);
            }}
            className="btn btn-secondary btn-sm"
            aria-label={auto ? pauseLabel : playLabel}
          >
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="currentColor">
              {auto ? <path d="M4.5 3h2.2v10H4.5zM9.3 3h2.2v10H9.3z" /> : <path d="M5 3.2v9.6L12.6 8z" />}
            </svg>
            {/* No celular, o rótulo curto; o completo fica no aria-label. */}
            <span className="sm:hidden" aria-hidden="true">
              {auto ? pauseShort : playShort}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">
              {auto ? pauseLabel : playLabel}
            </span>
          </button>
        )}
      </div>

      <div className="mt-6">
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
            {i === active && notHere && agent ? (
                /* Agente fora do Foco: o painel não mostra etapa nenhuma como se fosse dele. */
                <div
                  key={`fora-${agent.id}`}
                  ref={enter(12, 350)}
                  className="rounded-card border border-dashed border-cyan/40 bg-cyan/[0.04] p-5 sm:p-7"
                >
                  <p className="label-mono text-cyan">{agent.name}</p>
                  <p className="mt-3 font-display text-h3 font-semibold text-text">{agentNotHere.replace("{name}", agent.name)}</p>
                  {agent.company ? (
                    <p className="mt-3 max-w-measure text-text-2">{agentNotHereBody.replace("{company}", agent.company)}</p>
                  ) : null}
                  <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                    <a href={agentNotHereCta.href} className="btn-link [text-wrap:balance]">
                      {agentNotHereCta.label}
                      <Glyph dir="right" />
                    </a>
                    <span className="font-mono text-[0.75rem] text-text-3">{agentNotHereHint}</span>
                  </div>
                </div>
              ) : i === active ? (
                <div key={i} ref={enter(16, 450)}>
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
