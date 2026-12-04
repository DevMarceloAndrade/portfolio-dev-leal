import type { CSSProperties } from "react";
import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import type { Locale } from "@/lib/i18n";
import { Reveal, RevealItem } from "@/components/fx";
import { Rich, SmartLink } from "@/components/smart-link";
import { AgentRail } from "./agent-rail";
import { GateRun } from "./gate-run";
import { MetricBlock } from "./metric";
import { Pipeline } from "./pipeline";
import { SectionHead } from "./section-head";
import styles from "./method.module.css";
import { Glyph } from "@/components/icons";

const ROLE_TEXT = ["text-violet-text", "text-cyan", "text-lime"];

export function MethodSection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const m = c.home.method;
  const ui = homeUi[lang];
  const anchor = c.sectionAnchors.metodo;
  const titleId = `${anchor}-titulo`;

  const panels = m.steps.map((step) => (
    <div key={step.number} className="grid gap-8 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-7">
        <p className="label-mono text-cyan">{step.number.padStart(2, "0")}</p>
        <h3 className="mt-3 text-h2 font-bold">{step.title}</h3>
        <p className="mt-4 text-body-lg text-text-2">
          <Rich text={step.body} />
        </p>
        {step.artifact ? (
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
            {step.notes.map((n) => (
              <MetricBlock key={n.value} metric={n} lang={lang} howLabel={ui.howMeasured} size="md" accentClass="text-text" />
            ))}
          </div>
        </div>
      ) : step.outline?.length ? (
        // Passo sem números: o esqueleto do artefato ocupa a coluna da direita (sem metade vazia).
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
                    i === 0
                      ? "text-text"
                      : line.startsWith("#")
                        ? "text-cyan"
                        : line.startsWith("→")
                          ? "text-lime"
                          : "text-text-2"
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
  ));

  return (
    <section
      id={anchor}
      aria-labelledby={titleId}
      className={`${styles.band} cv-auto relative overflow-hidden border-y border-border bg-bg-2 py-16 md:py-24`}
      style={{ "--cv-h": "2350px", "--cv-h-t": "3010px", "--cv-h-m": "3820px" } as CSSProperties}
    >
      {/* Faixa full-bleed: grade, ruído e pulsos correndo pelas bordas. */}
      <div aria-hidden="true" className="grid-bg pointer-events-none absolute inset-0 opacity-70" />
      <div className="container-page relative">
        <SectionHead heading={m.heading} titleId={titleId} variant="left" accent="violet-text" highlight={lang === "en" ? "agents" : "agentes"} />
        {/* A bancada de agentes vem logo abaixo do título: é a peça-assinatura da seção. */}
        <Reveal variant="up" className="mt-10">
          <AgentRail data={m.agents} steps={m.steps.map((s) => ({ number: s.number, title: s.title, agents: s.agents }))} />
        </Reveal>

        <Reveal variant="up" delay={0.06} duration={0.5}>
          <p className="mt-10 max-w-measure text-h3 font-normal leading-snug text-text">{m.lead}</p>
        </Reveal>

        <Reveal variant="up" className="mt-8">
          {/* Sem cartão em volta (máx. 2 níveis de borda): um fio no topo separa o passo a passo,
              e o frame do artefato é a única moldura lá dentro. */}
          <div className="border-t border-border pt-8 sm:pt-10">
            <Pipeline
              steps={m.steps.map((s) => ({ number: s.number, title: s.title, role: s.role, agents: s.agents }))}
              agentHere={ui.method.agentHere}
              agentNotHere={ui.method.agentNotHere}
              agentNotHereBody={ui.method.agentNotHereBody}
              agentNotHereHint={ui.method.agentNotHereHint}
              agentNotHereCta={ui.method.agentNotHereCta}
              panels={panels}
              label={ui.method.pipelineLabel}
              stepOf={ui.method.stepOf}
              pauseLabel={ui.method.autoplayPause}
              playLabel={ui.method.autoplayPlay}
            />
          </div>
        </Reveal>

        <div className="mt-14 grid gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-6">
            <Reveal variant="clip">
              <h3 className="block-title">{ui.method.rolesTitle}</h3>
            </Reveal>
            {/* Lista com fios, não caixas empilhadas: o nome do papel em cor já separa um do outro. */}
            <Reveal as="ul" variant="left" stagger={0.1} className="mt-4 divide-y divide-border border-y border-border">
              {m.roles.map((r, i) => (
                <RevealItem as="li" key={r.who} variant="left" className="py-4">
                  <p className={`font-display text-h3 font-semibold ${ROLE_TEXT[i % 3]}`}>{r.who}</p>
                  <p className="mt-1 text-text-2">{r.does}</p>
                </RevealItem>
              ))}
            </Reveal>
            {m.rolesNote ? <p className="mt-4 text-small text-text-3">{m.rolesNote}</p> : null}
          </div>
          <Reveal variant="right" className="min-w-0 lg:col-span-6">
            <GateRun
              title={m.gate.title}
              file={ui.method.gateFile}
              sequence={m.gate.sequence}
              running={ui.method.gateRunning}
              passed={ui.method.gatePassed}
              replay={ui.method.gateReplay}
            />
            <p className="mt-4 text-small text-text-3">{m.gate.note}</p>
          </Reveal>
        </div>

        <Reveal variant="up" className="mt-14 grid gap-6 border-t border-border pt-10 lg:grid-cols-12">
          <p className="lg:col-span-12 lg:text-right">
            <SmartLink link={m.caseLink} className="btn-link">
              {m.caseLink.label}
              <Glyph />
            </SmartLink>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
