"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { AgentRail as AgentRailData } from "@/content/types";

/**
 * Evento com o agente escolhido ({ id, name }). O protocolo, logo acima, acende os passos
 * dele no Foco; não pausa a troca automática nem muda o painel aberto.
 */
export const AGENT_FOCUS_EVENT = "agent-focus";
export type AgentFocusDetail = { id: string; name: string } | null;

/** "Claude Code" → "claude-code": casa o nome das fichas dos passos com o id da faixa. */
export function agentKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

type Step = { number: string; title: string; agents?: string[] };

/**
 * Bancada de agentes do Método, depois do protocolo. Abre recolhida: só as 7 fichas e um
 * convite; o detalhe (No Foco, Na empresa) aparece na primeira escolha. É um grupo de rádio
 * (uma escolha só, setas movem e escolhem, roving tabindex) sem escolha inicial. Sem
 * aria-live: o anúncio de "selecionado" do rádio basta; o detalhe fica logo abaixo.
 */
export function AgentRail({ data, steps }: { data: AgentRailData; steps: Step[] }) {
  const uid = useId();
  const [active, setActive] = useState<string | null>(null);
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const detailRef = useRef<HTMLDivElement | null>(null);
  const agent = active ? data.items.find((a) => a.id === active) : undefined;

  // Só a escolha de quem lê avisa o protocolo (nenhum agente vem marcado de saída).
  useEffect(() => {
    if (!agent) return;
    const detail: AgentFocusDetail = { id: agent.id, name: agent.name };
    window.dispatchEvent(new CustomEvent(AGENT_FOCUS_EVENT, { detail }));
  }, [agent]);

  /**
   * Toque/clique no celular: se o detalhe ficou abaixo da dobra, rola até ele (só o
   * necessário). Teclado não entra aqui, para não tirar o foco do lugar.
   */
  function revealDetail() {
    if (!window.matchMedia("(max-width: 639px)").matches) return;
    requestAnimationFrame(() => {
      const el = detailRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.top >= 0 && r.bottom <= window.innerHeight) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    });
  }

  const n = data.items.length;
  const index = agent ? data.items.findIndex((a) => a.id === agent.id) : -1;

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    let next = -1;
    if (dir) next = index < 0 ? (dir > 0 ? 0 : n - 1) : (index + dir + n) % n;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    const target = data.items[next];
    if (!target) return;
    setActive(target.id);
    radios.current[next]?.focus();
  }

  const mySteps = agent ? steps.filter((s) => s.agents?.some((a) => agentKey(a) === agent.id)) : [];
  const foco = agent?.where.find((w) => w.context === "Foco")?.text;
  const company = agent?.where.find((w) => w.context !== "Foco")?.text;
  const stepList = mySteps.map((s) => `${s.number.padStart(2, "0")} ${s.title}`).join(" · ");
  const rows: { label: string; value: string; steps?: string; empty: boolean }[] = agent
    ? [
        { label: data.rows.foco, value: foco ?? data.noneFoco, steps: foco && stepList ? stepList : undefined, empty: !foco },
        { label: data.rows.company, value: company ?? data.none, empty: !company },
      ]
    : [];

  return (
    <div className="border-y border-border-strong/70 py-6 sm:py-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h3 id={`${uid}-titulo`} className="block-title">
          {data.title}
        </h3>
        <p className="font-mono text-[0.8125rem] text-text-2">
          <span aria-hidden="true" className="text-lime">
            ●
          </span>{" "}
          {data.legend.ok}
          <span aria-hidden="true" className="mx-2 text-text-3">
            ·
          </span>
          <span aria-hidden="true" className="text-cyan">
            ◌
          </span>{" "}
          {data.legend.testing}
        </p>
      </div>

      {/* Fichas compactas: no celular quebram em linha; do sm em diante, grade (uma fileira de 7 no xl). */}
      <div
        role="radiogroup"
        aria-labelledby={`${uid}-titulo`}
        onKeyDown={onKey}
        className="mt-5 flex flex-wrap gap-2 sm:grid sm:grid-cols-4 sm:gap-2.5 xl:grid-cols-7"
      >
        {data.items.map((a, i) => {
          const on = a.id === active;
          // Sem escolha ainda: a primeira ficha recebe o foco do Tab.
          const focusable = on || (index < 0 && i === 0);
          return (
            <button
              key={a.id}
              ref={(el) => {
                radios.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-describedby={on ? `${uid}-detalhe` : undefined}
              tabIndex={focusable ? 0 : -1}
              onClick={(e) => {
                setActive(a.id);
                // detail === 0: "clique" vindo do teclado (Enter/Espaço) — não rola.
                if (e.detail > 0) revealDetail();
              }}
              className={`group relative flex min-w-0 items-center gap-2 rounded-md border px-3 py-2 text-left transition-[border-color,background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan sm:flex-col sm:items-start sm:gap-1 sm:py-2.5 ${
                on ? "border-cyan/70 bg-cyan/[0.06]" : "border-border bg-bg/40 hover:border-border-strong hover:bg-surface/60"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" className={`text-[0.75rem] ${a.status === "ok" ? "text-lime" : "text-cyan"}`}>
                  {a.status === "ok" ? "●" : "◌"}
                </span>
                <span
                  className={`font-display text-[0.9375rem] leading-tight font-semibold [overflow-wrap:anywhere] sm:text-base ${
                    on ? "text-text" : "text-text-2 group-hover:text-text"
                  }`}
                >
                  {a.name}
                </span>
              </span>
              <span className="hidden font-mono text-[0.75rem] leading-tight text-text-3 sm:block">{a.integration}</span>
              {a.status === "testing" ? <span className="sr-only"> ({data.legend.testing})</span> : null}
            </button>
          );
        })}
      </div>

      {agent ? (
        <>
          {/* O detalhe abre com o nome do agente, estado e integração; embaixo, as mesmas duas linhas para todos. */}
          <div
            id={`${uid}-detalhe`}
            ref={detailRef}
            className="relative mt-4 scroll-mt-24 rounded-md border border-cyan/35 bg-cyan/[0.04] p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h4 className="font-display text-[1.375rem] leading-tight font-bold tracking-[-0.02em] text-text sm:text-[1.625rem]">
                {agent.name}
              </h4>
              <p className="font-mono text-[0.8125rem] text-text-2">
                <span aria-hidden="true" className={agent.status === "ok" ? "text-lime" : "text-cyan"}>
                  {agent.status === "ok" ? "●" : "◌"}
                </span>{" "}
                {agent.status === "ok" ? data.legend.ok : data.legend.testing}
                <span aria-hidden="true" className="mx-2 text-text-3">
                  ·
                </span>
                {agent.integration}
              </p>
              <p aria-hidden="true" className="ml-auto font-mono text-[0.75rem] text-text-2 tabular">
                {String(index + 1).padStart(2, "0")}/{String(n).padStart(2, "0")}
              </p>
            </div>
            <dl className="mt-4 space-y-2.5">
              {rows.map((r) => (
                <div key={r.label} className="grid gap-x-4 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
                  <dt className="label-mono pt-[0.45em] text-text-3">{r.label}</dt>
                  <dd className={`max-w-[60rem] text-body-lg ${r.empty ? "text-text-3" : "text-text"}`}>
                    {r.steps ? (
                      <span className="mr-2 inline-block rounded-xs border border-cyan/40 px-1.5 py-px align-[0.12em] font-mono text-[0.75rem] text-cyan">
                        {r.steps}
                      </span>
                    ) : null}
                    {r.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="mt-4 font-mono text-[0.75rem] text-text-2">
            <span aria-hidden="true" className="text-cyan">
              ↹{" "}
            </span>
            {data.hint}
            {mySteps.length ? <span className="text-text"> {data.hintSteps.replace("{name}", agent.name)}</span> : null}
          </p>
        </>
      ) : (
        <p className="mt-4 font-mono text-[0.75rem] text-text-2">
          <span aria-hidden="true" className="text-cyan">
            ↹{" "}
          </span>
          {data.prompt}
        </p>
      )}
    </div>
  );
}
