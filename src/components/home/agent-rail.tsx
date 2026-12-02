"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { AgentRail as AgentRailData } from "@/content/types";

/**
 * Evento com o agente escolhido ({ id, name, user }). Só a escolha de quem lê
 * (user: true) mexe no pipeline: pausa a troca automática e abre o passo dele.
 */
export const AGENT_FOCUS_EVENT = "agent-focus";
export type AgentFocusDetail = {
  id: string;
  name: string;
  user: boolean;
  /** O que o agente faz na empresa: o pipeline mostra isso quando ele não entrou no Foco. */
  company?: string;
} | null;

/** "Claude Code" → "claude-code": casa o nome das fichas dos passos com o id da faixa. */
export function agentKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

type Step = { number: string; title: string; agents?: string[] };

/**
 * Bancada de agentes do Método: "papel fixo, agente trocável". É um grupo de
 * rádio (uma escolha só, setas movem e escolhem, roving tabindex). O agente
 * escolhido mostra papel, Foco e empresa (sempre as mesmas três linhas) e
 * avisa o pipeline, que acende os passos dele. Sem aria-live: o anúncio de
 * "selecionado" do rádio basta; o detalhe fica logo abaixo para quem quiser ler.
 */
export function AgentRail({ data, steps }: { data: AgentRailData; steps: Step[] }) {
  const uid = useId();
  const [active, setActive] = useState(data.items[0]?.id ?? "");
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const detailRef = useRef<HTMLDivElement | null>(null);
  /** Vira true na primeira escolha de quem lê; antes disso o pipeline segue sozinho. */
  const [picked, setPicked] = useState(false);
  const agent = data.items.find((a) => a.id === active) ?? data.items[0];

  // No próximo quadro: o pipeline (montado depois, mais abaixo) já está ouvindo.
  useEffect(() => {
    const a = data.items.find((x) => x.id === active);
    // Antes da primeira escolha, avisa o agente marcado de saída (user: false): o pipeline
    // acende os passos dele sem pausar a troca automática.
    const detail: AgentFocusDetail = a
      ? { id: a.id, name: a.name, user: picked, company: a.where.find((w) => w.context !== "Foco")?.text }
      : null;
    const id = requestAnimationFrame(() => window.dispatchEvent(new CustomEvent(AGENT_FOCUS_EVENT, { detail })));
    return () => cancelAnimationFrame(id);
  }, [active, picked, data.items]);

  function choose(id: string) {
    setPicked(true);
    setActive(id);
  }

  /**
   * Toque/clique no celular: se o detalhe ficou abaixo da dobra, rola até ele
   * (só o necessário). Teclado não entra aqui, para não tirar o foco do lugar.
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

  if (!agent) return null;

  const n = data.items.length;
  const index = data.items.findIndex((a) => a.id === agent.id);

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    let next = -1;
    if (dir) next = (index + dir + n) % n;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    const target = data.items[next];
    if (!target) return;
    choose(target.id);
    radios.current[next]?.focus();
  }

  const mySteps = steps.filter((s) => s.agents?.some((a) => agentKey(a) === agent.id));
  const foco = agent.where.find((w) => w.context === "Foco")?.text;
  const company = agent.where.find((w) => w.context !== "Foco")?.text;
  const stepList = mySteps.map((s) => `${s.number.padStart(2, "0")} ${s.title}`).join(" · ");
  const rows: { label: string; value: string; steps?: string }[] = [
    { label: data.rows.role, value: agent.roles.join(" · ") },
    { label: data.rows.foco, value: foco ?? data.noneFoco, steps: foco && stepList ? stepList : undefined },
    { label: data.rows.company, value: company ?? data.none },
  ];

  return (
    <div className="border-y border-border-strong/70 py-6 sm:py-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h3 id={`${uid}-titulo`} className="label-mono text-text-2">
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

      <div
        role="radiogroup"
        aria-labelledby={`${uid}-titulo`}
        onKeyDown={onKey}
        className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-7"
      >
        {data.items.map((a, i) => {
          const on = a.id === agent.id;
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
              tabIndex={on ? 0 : -1}
              onClick={(e) => {
                choose(a.id);
                // detail === 0: "clique" vindo do teclado (Enter/Espaço) — não rola.
                if (e.detail > 0) revealDetail();
              }}
              className={`group relative flex min-h-[4.25rem] min-w-0 max-sm:odd:last:col-span-2 items-start gap-2.5 rounded-card border px-2.5 py-2.5 sm:px-3.5 text-left xl:flex-col xl:items-start xl:gap-2.5 xl:py-3.5 transition-[border-color,background-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan ${
                on
                  ? "border-cyan/70 bg-cyan/[0.07] shadow-glow-cyan"
                  : "border-border bg-bg/40 hover:border-border-strong hover:bg-surface/60"
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex size-7 shrink-0 items-center justify-center rounded-md border font-mono text-[0.625rem] sm:hidden xl:flex xl:size-8 xl:rounded-lg xl:text-[0.6875rem] font-semibold tracking-[0.04em] ${
                  on ? "border-cyan/70 text-cyan" : "border-border-strong text-text-2 group-hover:text-text"
                }`}
              >
                {a.mono}
              </span>
              <span className="w-full min-w-0">
                <span className={`block font-display text-base leading-tight font-semibold [overflow-wrap:anywhere] sm:text-[1.125rem] ${on ? "text-text" : "text-text-2 group-hover:text-text"}`}>
                  {a.name}
                </span>
                <span className="mt-1 flex items-baseline gap-1.5 font-mono text-[0.75rem] leading-tight text-text-2">
                  <span aria-hidden="true" className={a.status === "ok" ? "text-lime" : "text-cyan"}>
                    {a.status === "ok" ? "●" : "◌"}
                  </span>
                  <span className="min-w-0">
                    {a.integration}
                    {/* No celular, a ficha em validação ocupa a linha toda: o status vai junto, por extenso. */}
                    {a.status === "testing" ? (
                      <span aria-hidden="true" className="text-cyan sm:hidden">
                        {" "}· {data.legend.testing}
                      </span>
                    ) : null}
                  </span>
                </span>
                {a.status === "testing" ? <span className="sr-only"> ({data.legend.testing})</span> : null}
              </span>
            </button>
          );
        })}
      </div>

      {/* O detalhe abre com o nome do agente (lê sozinho, inclusive no leitor de tela),
          estado e integração em mono; embaixo, as mesmas três linhas para todos. */}
      <div
        id={`${uid}-detalhe`}
        ref={detailRef}
        className="relative mt-4 scroll-mt-24 rounded-card border border-cyan/35 bg-cyan/[0.04] p-4 sm:p-5 xl:mt-5"
      >
        {/* Bico ligando o detalhe à ficha ativa (só na fileira única de 7, no desktop largo). */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-[7px] hidden size-3 -translate-x-1/2 rotate-45 border-t border-l border-cyan/35 bg-[color-mix(in_oklab,var(--color-bg)_96%,var(--color-cyan))] transition-[left] duration-300 motion-reduce:transition-none xl:block"
          style={{ left: `calc((100% - 60px) / 7 * ${index + 0.5} + ${index * 10}px)` }}
        />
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
        {/* As mesmas três linhas para todos os agentes, com "—" quando não se aplica: altura e ritmo estáveis. */}
        <dl className="mt-4 space-y-2.5 md:min-h-[7.5rem]">
          {rows.map((r) => {
            const empty = r.value === data.none || r.value === data.noneFoco;
            return (
              <div key={r.label} className="grid gap-x-4 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
                <dt className="label-mono pt-[0.45em] text-text-3">{r.label}</dt>
                <dd className={`max-w-[60rem] text-body-lg ${empty ? "text-text-3" : "text-text"}`}>
                  {r.steps ? (
                    <span className="mr-2 inline-block rounded border border-cyan/40 px-1.5 py-px align-[0.12em] font-mono text-[0.75rem] text-cyan">
                      {r.steps}
                    </span>
                  ) : null}
                  {empty ? r.value : emphNumbers(r.value)}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
      {/* Dica numa linha curta; o aviso do pipeline só quando o agente entrou no Foco. */}
      <p className="mt-4 font-mono text-[0.75rem] text-text-2">
        <span aria-hidden="true" className="text-cyan">
          ↹{" "}
        </span>
        {data.hint}
        {mySteps.length ? <span className="text-text"> {data.hintSteps.replace("{name}", agent.name)}</span> : null}
      </p>
    </div>
  );
}

/** Destaca os números da frase (contagens e datas) em mono e na cor de acento. */
function emphNumbers(text: string) {
  return text.split(/(\d[\d./]*\d|\d)/).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="font-mono text-[0.92em] text-lime">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
