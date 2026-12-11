import type { CSSProperties } from "react";
import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import type { Locale } from "@/lib/i18n";
import { Reveal } from "@/components/fx";
import { Rich, SmartLink } from "@/components/smart-link";
import { Glyph } from "@/components/icons";
import { AgentRail } from "./agent-rail";
import { GateRun } from "./gate-run";
import { MetricBlock, MetricNumber } from "./metric";
import { Pipeline } from "./pipeline";
import { SectionHead } from "./section-head";
import styles from "./method.module.css";

/**
 * § 3 Método, na ordem de quem passa o olho: título (o protocolo numa linha), lead (o que um
 * time ganha), prova (a manchete do Foco ao lado do que o time já usa na empresa), o
 * protocolo (as cinco regras são as próprias abas) e, por último, a bancada de agentes,
 * recolhida até a primeira escolha.
 */
export function MethodSection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const m = c.home.method;
  const ui = homeUi[lang];
  const anchor = c.sectionAnchors.metodo;
  const titleId = `${anchor}-titulo`;
  const howLabel = ui.howMeasured;

  // O painel não repete a regra (ela já é o texto da aba): corpo, pontos e, à direita, o que
  // prova o passo (números do Foco), a forma do artefato ou o gate rodando.
  const panels = m.steps.map((step) => {
    const showArtifact = !!step.artifact && !step.outline?.length && !step.runsGate;
    return (
      <div key={step.number} className="grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <h4 className="label-mono text-cyan">
            {step.number.padStart(2, "0")} · {step.title}
          </h4>
          <p className="mt-3 text-body-lg text-text">
            <Rich text={step.body} />
          </p>
          {step.points?.length ? (
            <ul className="mt-4 space-y-2 text-text-2">
              {step.points.map((pt) => (
                <li key={pt} className="flex gap-3">
                  <span aria-hidden="true" className="mt-[0.8em] h-px w-3 shrink-0 bg-violet/60" />
                  <span className="min-w-0">
                    <Rich text={pt} />
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {showArtifact ? (
            <p className="mt-5 inline-flex max-w-full items-center gap-2 rounded-sm border border-border bg-bg/70 px-3 py-2 font-mono text-[0.8rem] text-lime">
              <span aria-hidden="true" className="text-text-3">
                $
              </span>
              <span className="min-w-0 break-words">{step.artifact}</span>
            </p>
          ) : null}
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.75rem]">
            <span className="text-text-3">{ui.method.stepAgents}:</span>
            <span className="text-text">{step.role}</span>
            {step.agents?.length ? (
              <>
                <span aria-hidden="true" className="text-text-3">
                  ·
                </span>
                <span className="text-text-3">{ui.method.stepWho}:</span>
                <span className="text-cyan">{step.agents.join(", ")}</span>
              </>
            ) : null}
          </p>
        </div>
        {step.notes?.length ? (
          <div className="min-w-0 lg:col-span-5">
            <p className="label-comment mb-4">{m.measuredLabel}</p>
            <div className="space-y-6 border-l border-violet/40 pl-5">
              {step.notes.map((note) => (
                <MetricBlock key={note.value} metric={note} lang={lang} howLabel={howLabel} size="md" accentClass="text-text" />
              ))}
            </div>
          </div>
        ) : step.runsGate ? (
          <div className="min-w-0 lg:col-span-5">
            <GateRun
              title={m.gate.title}
              file={ui.method.gateFile}
              sequence={m.gate.sequence}
              running={ui.method.gateRunning}
              passed={ui.method.gatePassed}
              replay={ui.method.gateReplay}
            />
          </div>
        ) : step.outline?.length ? (
          <div className="min-w-0 lg:col-span-5">
            <p className="label-comment mb-4">{ui.method.outlineLabel}</p>
            <div className="overflow-hidden rounded-md border border-border bg-bg/70">
              <p className="flex items-center gap-2 border-b border-border px-4 py-2.5 font-mono text-[0.75rem] text-text-3">
                <span aria-hidden="true" className="text-lime">
                  {"~/"}
                </span>
                <span className="min-w-0 truncate">{step.artifact}</span>
              </p>
              <ol className="space-y-1.5 px-4 py-4 font-mono text-[0.8125rem] leading-relaxed">
                {step.outline.map((line, i) => (
                  <li
                    key={line}
                    className={
                      i === 0 ? "text-text" : line.startsWith("#") ? "text-cyan" : line.startsWith("→") ? "text-lime" : "text-text-2"
                    }
                  >
                    {line}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : null}
      </div>
    );
  });

  const headline = m.proof.headline;

  return (
    <section
      id={anchor}
      aria-labelledby={titleId}
      className={`${styles.band} cv-auto relative overflow-hidden border-y border-border bg-bg-2 py-16 md:py-24`}
      style={{ "--cv-h": "1860px", "--cv-h-t": "2620px", "--cv-h-m": "3180px" } as CSSProperties}
    >
      {/* Faixa full-bleed com a grade ao fundo. */}
      <div aria-hidden="true" className="grid-bg pointer-events-none absolute inset-0 opacity-70" />
      <div className="container-page relative">
        <SectionHead heading={m.heading} titleId={titleId} variant="left" accent="violet-text" highlight={m.heading.highlight} />
        <Reveal variant="up" delay={0.06} duration={0.5}>
          <p className="mt-8 max-w-measure text-h3 font-normal leading-snug text-text">{m.lead}</p>
        </Reveal>

        {/* Prova: a manchete do Foco (as correções da revisão, com um P0 concreto) e um número de apoio, ao lado do
            que o time já usa na empresa. Cada lado termina no estudo dele. */}
        <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-10">
          <Reveal variant="up" className="min-w-0 lg:col-span-7">
            <h3 className="label-comment mb-5">{m.proof.label}</h3>
            <div className="border-l border-violet/40 pl-5">
              <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
                <p className="shrink-0">
                  <MetricNumber
                    value={headline.value}
                    lang={lang}
                    className="font-mono text-[clamp(4rem,2.9rem+4.4vw,6.75rem)] font-bold leading-[0.8] tracking-[-0.06em] text-text"
                  />
                </p>
                <p className="max-w-[21ch] pb-1 font-display text-h3 font-semibold leading-tight text-text">{headline.label}</p>
              </div>
              <p className="mt-5 max-w-[58ch] text-body-lg text-text-2">{m.proof.example}</p>
              <p className="mt-2 font-mono text-[0.75rem] leading-snug text-text-2 md:text-[0.72rem] md:text-text-3">
                <span className="text-text-3">
                  {"// "}
                  {howLabel}:
                </span>{" "}
                {headline.method}
              </p>
              <div className="mt-7 space-y-6 border-t border-border pt-6">
                {m.proof.support.map((metric) => (
                  <MetricBlock key={metric.value} metric={metric} lang={lang} howLabel={howLabel} size="md" accentClass="text-text" />
                ))}
              </div>
              <p className="mt-6">
                <SmartLink link={m.proof.link} className="btn-link text-small">
                  {m.proof.link.label}
                  <Glyph dir="right" />
                </SmartLink>
              </p>
            </div>
          </Reveal>
          <Reveal variant="up" delay={0.08} className="min-w-0 lg:col-span-5">
            <p className="label-comment mb-5">{m.team.label}</p>
            <div className="border-l border-lime/40 pl-5">
              <h3 className="text-h3 font-semibold leading-snug text-text">{m.team.title}</h3>
              {/* O que os hooks barram vem antes do número: assim o 465 se lê como controle, não como atrito. */}
              <ul className="mt-5 space-y-2 text-text-2">
                {m.team.points.map((pt) => (
                  <li key={pt} className="flex gap-3">
                    <span aria-hidden="true" className="mt-[0.8em] h-px w-3 shrink-0 bg-lime/60" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              {m.team.metric ? (
                <div className="mt-6">
                  <MetricBlock metric={m.team.metric} lang={lang} howLabel={howLabel} size="md" accentClass="text-text" />
                </div>
              ) : null}
              <p className="mt-6">
                <SmartLink link={m.team.link} className="btn-link text-small">
                  {m.team.link.label}
                  <Glyph dir="right" />
                </SmartLink>
              </p>
            </div>
          </Reveal>
        </div>

        {/* O protocolo: as cinco regras são as próprias abas (sem lista à parte repetindo). */}
        <Reveal variant="up" className="mt-16">
          <h3 className="label-comment">{ui.method.rulesTitle}</h3>
          <div className="mt-4">
            <Pipeline
              steps={m.steps.map((s) => ({ number: s.number, title: s.title, rule: s.rule, agents: s.agents }))}
              panels={panels}
              label={ui.method.pipelineLabel}
              stepOf={ui.method.stepOf}
              pauseLabel={ui.method.autoplayPause}
              playLabel={ui.method.autoplayPlay}
              agentHere={ui.method.agentHere}
            />
          </div>
        </Reveal>

        {/* A bancada vem depois do protocolo e abre recolhida: quem quer o detalhe escolhe um agente. */}
        <Reveal variant="up" className="mt-14">
          <AgentRail data={m.agents} steps={m.steps.map((s) => ({ number: s.number, title: s.title, agents: s.agents }))} />
        </Reveal>
      </div>
    </section>
  );
}
