import Link from "next/link";
import type { CSSProperties } from "react";
import { content, casePath } from "@/content";
import { homeUi } from "@/content/home-ui";
import type { CaseId, Metric, WorkIndexEntry } from "@/content/types";
import type { Locale } from "@/lib/i18n";
import { Magnetic, Reveal, RevealItem, SpotlightCard } from "@/components/fx";
import { FocoShowcase } from "@/components/showcase/foco-showcase";
import { EcosystemVisual, MapaVisual } from "@/components/showcase/case-visuals";
import { MetricBlock } from "./metric";
import { SectionHead } from "./section-head";
import { Glyph } from "@/components/icons";

/** Cenas cuja vitrine ocupa a largura toda (texto em cima, vitrine embaixo). */
const WIDE: Partial<Record<CaseId, true>> = { "foco-contabilidade": true };

type Accent = { css: string; text: string };

const ACCENTS: Record<CaseId, Accent> = {
  "foco-contabilidade": {
    css: "var(--violet)",
    text: "text-violet-text",
  },
  "community-memory": {
    css: "var(--cyan)",
    text: "text-cyan",
  },
  "mapa-de-projeto": {
    css: "var(--lime)",
    text: "text-lime",
  },
};

/** Os três números principais do estudo (os não "minor", na ordem do estudo). */
function headlineMetrics(metrics: Metric[]): Metric[] {
  return metrics.filter((m) => !m.minor).slice(0, 3);
}

/* -------------------------------------------------------------- visuais */

function FocoVisual({ lang }: { lang: Locale }) {
  return <FocoShowcase lang={lang} compact id="vitrine-foco-home" />;
}

const VISUALS: Record<CaseId, (p: { lang: Locale }) => React.ReactNode> = {
  "foco-contabilidade": FocoVisual,
  "community-memory": EcosystemVisual,
  "mapa-de-projeto": MapaVisual,
};

/* ----------------------------------------------------------------- cena */

/**
 * "Mapa de Projeto (RAG lexical)" → só "Mapa de Projeto": o parêntese já está
 * nas tags da stack, e os três cartões ficam com a mesma estrutura.
 */
function SceneTitle({ title }: { title: string }) {
  const m = title.match(/^(.*?)\s*\([^)]*\)$/);
  return <>{m ? m[1] : title}</>;
}

/** Altura do conteúdo do cartão [1440/1024, 768, 390] para o content-visibility. */
const CARD_CV_H: Partial<Record<CaseId, [number, number, number]>> = {
  "foco-contabilidade": [2690, 2890, 4250],
  "mapa-de-projeto": [1100, 1485, 1960],
  "community-memory": [1010, 1460, 1980],
};

function Scene({ entry, lang, index }: { entry: WorkIndexEntry; lang: Locale; index: number }) {
  const c = content[lang];
  const ui = homeUi[lang];
  const accent = ACCENTS[entry.caseId];
  const study = c.cases[entry.caseId];
  const metrics = headlineMetrics(study.numbers);
  const wide = WIDE[entry.caseId] === true;
  const flip = !wide && index % 2 === 1;
  const Visual = VISUALS[entry.caseId];
  const titleId = `estudo-${entry.caseId}`;
  const href = casePath(lang, entry.caseId);
  const cv = index > 0 ? CARD_CV_H[entry.caseId] : undefined;

  return (
    // Do segundo estudo em diante, cada cartão pula o layout até chegar perto da
    // vista (o primeiro encosta no hero e pinta junto). Altura do conteúdo de cada
    // cartão (1440/1024, 768, 390 px): a do Foco inclui a vitrine.
    <li
      aria-labelledby={titleId}
      className={cv ? "cv-auto relative" : "relative"}
      style={{ "--accent": accent.css, ...(cv ? { "--cv-h": `${cv[0]}px`, "--cv-h-t": `${cv[1]}px`, "--cv-h-m": `${cv[2]}px` } : null) } as CSSProperties}
    >
      <SpotlightCard
        className="relative overflow-clip rounded-lg bg-surface/45 shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]"
      >
        {/* Sem fio colorido no topo (r2): a cor do estudo fica só no índice [01] e no nó do
            grafo; o fio de acento é reservado ao estado ativo (Anexo V). */}
        <div className="relative grid gap-10 p-5 pt-6 sm:p-8 lg:grid-cols-12 lg:gap-12 lg:p-12">
          <Reveal
            variant={flip ? "right" : "left"}
            stagger={0.08}
            // Ao lado do visual, o texto centraliza na altura dele (sem vão no fim de uma das colunas).
            className={`min-w-0 ${wide ? "lg:order-1 lg:col-span-7" : "lg:col-span-5 lg:self-center"} ${flip ? "lg:order-2" : ""}`}
          >
            <RevealItem>
              <p className="label-mono flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className={accent.text}>
                  <span aria-hidden="true">[{entry.number}]</span>
                  <span className="sr-only">{study.header.kicker}</span>
                </span>
                {entry.period ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{entry.period}</span>
                  </>
                ) : null}
              </p>
            </RevealItem>
            <RevealItem>
              <h3 id={titleId} className="mt-4 text-h1 font-bold">
                <Link href={href} className="text-text transition-colors duration-200 hover:text-[var(--accent)] focus-visible:outline-none">
                  <SceneTitle title={entry.title} />
                </Link>
              </h3>
            </RevealItem>
            <RevealItem>
              <p className="mt-5 text-body-lg text-text">{entry.result}</p>
              <p className="mt-2 font-mono text-[0.75rem] text-text-3">
                <span className="text-text-3">{"// "}{ui.howMeasured}:</span> {entry.resultMethod}
              </p>
            </RevealItem>
            <RevealItem>
              {/* Stack em linha mono, sem moldura: chip com borda fica para o que é clicável. */}
              <ul className="mt-6 flex flex-wrap gap-x-2 gap-y-1 font-mono text-[0.75rem] text-text-2" aria-label="Stack">
                {entry.tags.map((t, i) => (
                  <li key={t} className="flex items-center gap-2">
                    {i > 0 ? (
                      <span aria-hidden="true" className="text-text-3">
                        /
                      </span>
                    ) : null}
                    {t}
                  </li>
                ))}
              </ul>
            </RevealItem>
            <RevealItem>
              <p className="mt-8">
                <Magnetic strength={0.2}>
                  <Link href={href} className="btn btn-secondary btn-lg" aria-label={`${entry.linkLabel}: ${entry.title}`}>
                    {entry.linkLabel}
                    <Glyph dir="right" />
                  </Link>
                </Magnetic>
              </p>
            </RevealItem>
          </Reveal>

          <Reveal
            variant={index === 1 ? "blur" : "scale"}
            delay={0.12}
            className={`min-w-0 ${wide ? "lg:order-3 lg:col-span-12" : "lg:col-span-7 lg:self-center"} ${flip ? "lg:order-1" : ""}`}
          >
            <Visual lang={lang} />
          </Reveal>

          <Reveal
            variant="up"
            stagger={0.1}
            // Estudo largo (Foco): os números sobem para a direita do texto, no
            // lugar do vão acima da vitrine; nos outros, faixa no pé do cartão.
            className={
              wide
                ? "grid gap-8 border-t border-border pt-8 sm:grid-cols-3 lg:order-2 lg:col-span-5 lg:grid-cols-1 lg:content-center lg:gap-7 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0"
                : "grid gap-8 border-t border-border pt-8 sm:grid-cols-3 lg:order-3 lg:col-span-12"
            }
          >
            {metrics.map((m) => (
              <RevealItem key={m.label}>
                <MetricBlock
                  metric={m}
                  lang={lang}
                  howLabel={ui.howMeasured}
                  size="md"
                  reserveSub={
                    metrics.some((x) => x.parts?.length === 2) ? (wide ? "hidden sm:block lg:hidden" : "hidden sm:block") : undefined
                  }
                />
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </SpotlightCard>
    </li>
  );
}

export function WorkSection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const w = c.home.work;
  const anchor = c.sectionAnchors.trabalho;
  const titleId = `${anchor}-titulo`;
  return (
    // Sem content-visibility na seção: ela encosta no hero e sempre pintava junto com ele;
    // quem pula o layout são os cartões abaixo do primeiro.
    <section id={anchor} aria-labelledby={titleId} className="relative pb-16 pt-16 md:pb-20 md:pt-20">
      <div className="container-page">
        <SectionHead
          heading={w.heading}
          titleId={titleId}
          variant="skew"
          numeral={false}
          highlight={lang === "en" ? "case studies" : "estudos de caso"}
        />
        <ol className="mt-12 space-y-10 md:mt-16 md:space-y-16">
          {w.entries.map((entry, i) => (
            <Scene key={entry.caseId} entry={entry} lang={lang} index={i} />
          ))}
        </ol>
      </div>
    </section>
  );
}
