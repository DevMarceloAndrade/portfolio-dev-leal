import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { content, casePath } from "@/content";
import { figureImages } from "@/content/figures";
import { homeUi } from "@/content/home-ui";
import mapIndex from "@/content/map/index.json";
import type { CaseId, Metric, WorkIndexEntry } from "@/content/types";
import type { Locale } from "@/lib/i18n";
import { query, type MapRecord } from "@/lib/map/query";
import { Magnetic, Reveal, RevealItem, SpotlightCard, Tilt, TiltImage } from "@/components/fx";
import { MetricBlock } from "./metric";
import { PlayInView } from "./play-in-view";
import { RunCommandButton } from "./run-command-button";
import { Parallax } from "./scene-parallax";
import { SectionHead } from "./section-head";
import styles from "./scenes.module.css";

type Accent = { css: string; text: string; chip: string; spot: string };

const ACCENTS: Record<CaseId, Accent> = {
  "foco-contabilidade": {
    css: "var(--violet)",
    text: "text-violet-text",
    chip: "border-violet/40 bg-violet/10 text-violet-text",
    spot: "rgb(124 92 255)",
  },
  "community-memory": {
    css: "var(--cyan)",
    text: "text-cyan",
    chip: "border-cyan/35 bg-cyan/10 text-cyan",
    spot: "rgb(44 229 255)",
  },
  "mapa-de-projeto": {
    css: "var(--lime)",
    text: "text-lime",
    chip: "border-lime/35 bg-lime/10 text-lime",
    spot: "rgb(198 255 61)",
  },
};

/** Os três números principais do estudo (os não "minor", na ordem do estudo). */
function headlineMetrics(metrics: Metric[]): Metric[] {
  return metrics.filter((m) => !m.minor).slice(0, 3);
}

/* -------------------------------------------------------------- visuais */

function FocoVisual({ lang }: { lang: Locale }) {
  const main = figureImages["foco-portal-notas"];
  const phone = figureImages["foco-app-equipe"];
  return (
    <div className="relative pb-10 pr-6 sm:pr-16 md:pb-16">
      <TiltImage
        src={main.src}
        alt={main.alt[lang]}
        width={main.width}
        height={main.height}
        sizes="(min-width: 1024px) 44rem, 92vw"
        max={7}
        className={`${styles.lightFrame} overflow-hidden rounded-card border border-violet/40 bg-bg-2 p-2 shadow-[0_40px_90px_-30px_rgb(124_92_255/0.75),0_0_0_1px_rgb(5_6_11)]`}
      />
      <div className="absolute -bottom-2 right-0 w-[30%] max-w-[11rem] sm:w-[26%]">
        <Tilt max={10} className="rounded-[1.4rem]">
          <div
            className={`animate-float overflow-hidden rounded-[1.4rem] border border-violet/50 bg-bg p-1 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.8),0_0_40px_-10px_rgb(124_92_255/0.6)]`}
          >
            <Image
              src={phone.src}
              alt={phone.alt[lang]}
              width={phone.width}
              height={phone.height}
              sizes="11rem"
              className="block h-auto w-full rounded-[1.1rem]"
            />
          </div>
        </Tilt>
      </div>
    </div>
  );
}

function MemoryVisual({ lang }: { lang: Locale }) {
  const arch = content[lang].cases["community-memory"].architecture;
  const ui = homeUi[lang].scene;
  // Só as camadas do motor (sem clientes externos, cofres e o que é só especificação).
  const layers = arch.nodes.filter((n) => !n.variant || n.variant === "accent").filter((n) => !n.id.startsWith("vault"));
  const rows = [...new Set(layers.map((n) => n.row))].sort((a, b) => a - b);
  return (
    <figure>
      <Tilt max={6} className="rounded-panel">
        <div className="relative rounded-panel border border-cyan/25 bg-bg-2/80 p-4 sm:p-6">
          <p className="label-mono mb-4 flex items-center gap-2">
            <span className="inline-block size-2 rounded-full bg-cyan shadow-glow-cyan" aria-hidden="true" />
            {ui.layersTitle}
          </p>
          <ol className={styles.plates}>
            {rows.map((row, i) => (
              <li
                key={row}
                className={styles.plate}
                style={{ "--i": i, "--depth": (rows.length - i) * 6 } as CSSProperties}
              >
                <ul className="flex flex-wrap gap-x-5 gap-y-2">
                  {layers
                    .filter((n) => n.row === row)
                    .map((n) => (
                      <li key={n.id} className="min-w-0">
                        <span
                          className={`font-mono text-small font-medium ${n.variant === "accent" ? "text-lime" : "text-text"}`}
                        >
                          {n.label}
                        </span>
                        {n.sub ? (
                          <span className="block font-mono text-[0.7rem] leading-snug text-text-3">{n.sub}</span>
                        ) : null}
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </Tilt>
      <figcaption className="mt-3 text-small text-text-3">{arch.intro}</figcaption>
    </figure>
  );
}

function MapaVisual({ lang }: { lang: Locale }) {
  const q = content[lang].home.query;
  const ui = homeUi[lang].scene;
  const result = query(mapIndex as MapRecord[], q.initialQuery);
  const lines = result.lines.slice(0, 6);
  const max = Math.max(...lines.map((l) => l.score), 1);
  const nf = new Intl.NumberFormat(content[lang].htmlLang);
  const budget = q.results.budgetTemplate
    .replace("{used}", nf.format(result.usedTokens))
    .replace("{budget}", nf.format(result.budget));
  return (
    <figure>
      <PlayInView playClass={styles.playing}>
        <SpotlightCard
          color="rgb(198 255 61)"
          className="rounded-panel border border-lime/25 bg-bg-2/85 font-mono text-small shadow-[0_40px_80px_-40px_rgb(198_255_61/0.35)]"
        >
          <div className="flex items-center gap-2 border-b border-border px-4 py-3 text-text-3">
            <span className="size-2.5 rounded-full bg-magenta/80" aria-hidden="true" />
            <span className="size-2.5 rounded-full bg-cyan/70" aria-hidden="true" />
            <span className="size-2.5 rounded-full bg-lime/80" aria-hidden="true" />
            <span className="ml-2 truncate text-[0.78rem]">
              query.ts &ldquo;{q.initialQuery}&rdquo; --budget-tokens {result.budget}
            </span>
          </div>
          <ol className="space-y-2.5 px-4 py-4">
            {lines.map((l, i) => (
              <li key={`${l.kind}:${l.path}:${l.key}`} className="grid grid-cols-[1.4rem_minmax(0,1fr)_auto] items-center gap-x-3">
                <span className="text-text-3 tabular">{i + 1}</span>
                <span className="min-w-0">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="shrink-0 text-[0.7rem] uppercase tracking-[0.08em] text-cyan">{l.kind}</span>
                    <span className="truncate text-text">{l.key}</span>
                  </span>
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-border">
                    <span
                      className={`${styles.scoreBar} block h-full rounded-full gradient-bg`}
                      style={{ width: `${(l.score / max) * 100}%`, "--i": i } as CSSProperties}
                    />
                  </span>
                </span>
                <span className="text-lime tabular">{l.score.toLocaleString(content[lang].htmlLang)}</span>
              </li>
            ))}
          </ol>
          <div className="border-t border-border px-4 py-3">
            <div className="flex items-center justify-between text-[0.75rem] text-text-3">
              <span className="uppercase tracking-[0.08em]">{q.results.budgetLabel}</span>
              <span className="text-text-2 tabular">{budget}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
              <div
                className={`${styles.budget} h-full rounded-full bg-lime shadow-glow-lime`}
                style={{ width: `${(result.usedTokens / result.budget) * 100}%` }}
              />
            </div>
          </div>
        </SpotlightCard>
      </PlayInView>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3 text-small text-text-3">
        <span>{ui.queryCaption}</span>
        <RunCommandButton cmd={`${ui.terminalVerb} ${q.initialQuery}`} label={ui.runInTerminal} />
      </figcaption>
    </figure>
  );
}

const VISUALS: Record<CaseId, (p: { lang: Locale }) => React.ReactNode> = {
  "foco-contabilidade": FocoVisual,
  "community-memory": MemoryVisual,
  "mapa-de-projeto": MapaVisual,
};

/* ----------------------------------------------------------------- cena */

/** "Mapa de Projeto (RAG lexical)" → título + parêntese menor, em mono, na linha de baixo. */
function SceneTitle({ title }: { title: string }) {
  const m = title.match(/^(.*?)\s*(\([^)]*\))$/);
  if (!m) return <>{title}</>;
  return (
    <>
      {m[1]}
      {/* Bloco dentro de um link com background-clip:text: cor própria, senão some. */}
      <span className="mt-2 block font-mono text-h3 font-medium tracking-normal text-[var(--accent)] [-webkit-text-fill-color:var(--accent)]">
        {m[2]}
      </span>
    </>
  );
}

function Scene({ entry, lang, index }: { entry: WorkIndexEntry; lang: Locale; index: number }) {
  const c = content[lang];
  const ui = homeUi[lang];
  const accent = ACCENTS[entry.caseId];
  const study = c.cases[entry.caseId];
  const metrics = headlineMetrics(study.numbers);
  const flip = index % 2 === 1;
  const Visual = VISUALS[entry.caseId];
  const titleId = `estudo-${entry.caseId}`;
  const href = casePath(lang, entry.caseId);

  return (
    <li aria-labelledby={titleId} className="relative" style={{ "--accent": accent.css } as CSSProperties}>
      <SpotlightCard
        color={accent.spot}
        size={560}
        className="relative overflow-hidden rounded-panel border border-border bg-surface/55 backdrop-blur-sm"
      >
        {/* halo de cor da cena */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-40 size-[34rem] rounded-full opacity-25 blur-3xl ${flip ? "-left-40" : "-right-40"}`}
          style={{ background: `radial-gradient(circle, ${accent.css}, transparent 65%)` }}
        />
        {/* segundo halo, do lado oposto: cada cena tem uma cor dominante */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-48 size-[40rem] rounded-full opacity-[0.14] blur-3xl ${flip ? "-right-48" : "-left-48"}`}
          style={{ background: `radial-gradient(circle, ${accent.css}, transparent 65%)` }}
        />
        <Parallax
          speed={90}
          className={`pointer-events-none absolute top-6 hidden select-none md:block ${flip ? "left-8" : "right-8"}`}
        >
          <span
            aria-hidden="true"
            className={`${styles.bigNumber} block font-display text-[clamp(7rem,18vw,15rem)] font-bold leading-none tracking-[-0.06em]`}
          >
            {entry.number}
          </span>
        </Parallax>

        <div className="relative grid gap-10 p-5 pt-6 sm:p-8 md:pt-32 lg:grid-cols-12 lg:gap-12 lg:p-12 lg:pt-36">
          <Reveal
            variant={flip ? "right" : "left"}
            stagger={0.08}
            className={`min-w-0 lg:col-span-5 ${flip ? "lg:order-2" : ""}`}
          >
            <RevealItem>
              <span
                aria-hidden="true"
                className={`${styles.bigNumber} mb-2 block font-display text-[6.5rem] font-bold leading-[0.85] tracking-[-0.06em] md:hidden`}
              >
                {entry.number}
              </span>
              <p className="label-mono flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className={accent.text}>{study.header.kicker}</span>
                <span aria-hidden="true">·</span>
                <span>{entry.period}</span>
              </p>
            </RevealItem>
            <RevealItem>
              <h3 id={titleId} className="mt-4 text-h1 font-bold">
                <Link href={href} className="gradient-text animate-gradient-pan focus-visible:outline-none">
                  <SceneTitle title={entry.title} />
                </Link>
              </h3>
            </RevealItem>
            <RevealItem>
              <p className="mt-5 text-body-lg text-text">{entry.result}</p>
              <p className="mt-2 font-mono text-[0.75rem] text-text-3">
                <span className="uppercase tracking-[0.08em]">{ui.howMeasured}:</span> {entry.resultMethod}
              </p>
            </RevealItem>
            <RevealItem>
              <ul className="mt-6 flex flex-wrap gap-2" aria-label="Stack">
                {entry.tags.map((t) => (
                  <li key={t} className={`rounded-full border px-3 py-1 font-mono text-[0.75rem] ${accent.chip}`}>
                    {t}
                  </li>
                ))}
              </ul>
            </RevealItem>
            <RevealItem>
              <p className="mt-8">
                <Magnetic>
                  <Link
                    href={href}
                    className="group inline-flex items-center gap-3 rounded-full border border-border-strong bg-bg/60 px-5 py-3 font-medium text-text transition-[box-shadow,border-color] duration-200 hover:border-transparent hover:glow"
                    aria-label={`${entry.linkLabel}: ${entry.title}`}
                  >
                    {entry.linkLabel}
                    <span
                      aria-hidden="true"
                      className={`grid size-7 place-items-center rounded-full bg-[var(--accent)] text-bg transition-transform duration-300 group-hover:translate-x-1`}
                    >
                      →
                    </span>
                  </Link>
                </Magnetic>
              </p>
            </RevealItem>
          </Reveal>

          <Reveal
            variant={index === 1 ? "blur" : "scale"}
            delay={0.12}
            className={`min-w-0 lg:col-span-7 ${flip ? "lg:order-1" : ""}`}
          >
            <Visual lang={lang} />
          </Reveal>

          <Reveal
            variant="up"
            stagger={0.1}
            className="grid gap-8 border-t border-border pt-8 sm:grid-cols-3 lg:order-3 lg:col-span-12"
          >
            {metrics.map((m) => (
              <RevealItem key={m.label}>
                <MetricBlock metric={m} lang={lang} howLabel={ui.howMeasured} size="md" accentClass={accent.text} />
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
    <section id={anchor} aria-labelledby={titleId} className="relative pb-20 pt-16 md:pb-28 md:pt-20">
      <div className="container-page">
        <SectionHead
          heading={w.heading}
          titleId={titleId}
          variant="skew"
          accent="lime"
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
