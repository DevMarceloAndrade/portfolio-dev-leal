import Link from "next/link";
import type { ReactNode } from "react";
import { content } from "@/content";
import { figureImages } from "@/content/figures";
import { pagesUi } from "@/content/pages-ui";
import type { CaseId, CaseStudy as CaseData, Figure as FigureData, Paragraph } from "@/content/types";
import { getPath, type Locale } from "@/lib/i18n";
import { Adr } from "./adr";
import { CaseToc } from "./case-toc";
import { Diagram } from "./diagram";
import { Figure, figureDisplay } from "./figure";
import { FocoShowcase } from "./showcase/foco-showcase";
import { MapaVisual, MemoryVisual } from "./showcase/case-visuals";
import { focoShowcase } from "@/content/showcase";
import { Magnetic, Reveal, SpotlightCard, type RevealVariant } from "./fx";
import { Marginalia } from "./marginalia";
import { NumberRow } from "./number-row";
import { SectionHeading } from "./section-heading";
import { Rich, SmartLink } from "./smart-link";
import styles from "./case-study.module.css";
import { Arrow } from "@/components/icons";

type CaseSectionKey = keyof (typeof content)["pt"]["caseUi"]["sections"];

/** Entradas variadas por seção, para não repetir o mesmo fade-up. */
const sectionReveal: Record<CaseSectionKey, RevealVariant> = {
  problem: "blur",
  approach: "left",
  architecture: "scale",
  decisions: "skew",
  numbers: "up",
  figures: "down",
  notYet: "right",
  next: "blur",
};

function CaseSection({
  id,
  number,
  label,
  reveal,
  children,
}: {
  id: string;
  number: number;
  label: string;
  reveal: RevealVariant;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-[calc(var(--header-h)+1.5rem)] border-t border-border py-16 first:border-t-0 first:pt-4 md:py-24 lg:first:pt-6">
      <Reveal variant="left" duration={0.9} amount={0.2}>
        <SectionHeading label={`${String(number).padStart(2, "0")} /`} title={label} titleId={`${id}-titulo`} size="h1" />
      </Reveal>
      <Reveal variant={reveal} delay={0.08} amount={0.08} className="mt-10 md:mt-12">
        {children}
      </Reveal>
    </section>
  );
}

/** Parágrafos da abordagem: cada um num bloco numerado, com a nota em mono. */
function Paragraphs({ items }: { items: Paragraph[] }) {
  return (
    <ol className="space-y-3">
      {items.map((item, i) => {
        const text = typeof item === "string" ? item : item.text;
        const head = typeof item === "string" ? undefined : item.head;
        const note = typeof item === "string" ? undefined : item.note;
        return (
          <li
            key={text}
            className="group grid gap-x-5 gap-y-2 rounded-card border border-border bg-surface/40 p-5 transition-[border-color,background-color] duration-300 hover:border-violet/50 hover:bg-surface/80 sm:grid-cols-[2.5rem_minmax(0,1fr)] md:p-6"
          >
            <span aria-hidden="true" className="font-mono text-small text-violet-text tabular transition-colors group-hover:text-lime">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <p className="text-text-2">
                {head ? (
                  <>
                    <strong className="font-semibold text-text">{head}</strong>{" "}
                  </>
                ) : null}
                <Rich text={text} />
              </p>
              {note ? (
                <p className="mt-3 font-mono text-label text-cyan">
                  <span aria-hidden="true" className="text-text-3">
                    {"// "}
                  </span>
                  {note}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Primeira frase de um parágrafo (até o primeiro ". "). */
function firstSentence(text: string) {
  const i = text.indexOf(". ");
  return i === -1 ? text : text.slice(0, i + 1);
}

function figureGroups(figures: FigureData[]) {
  // Capturas pequenas seguidas ficam lado a lado; as demais, sozinhas.
  const groups: { figure: FigureData; number: number }[][] = [];
  figures.forEach((figure, i) => {
    const small = !["wide", "natural"].includes(figureDisplay(figure));
    const last = groups.at(-1);
    const lastSmall = last?.every(({ figure: f }) => !["wide", "natural"].includes(figureDisplay(f)));
    if (small && last && lastSmall) last.push({ figure, number: i + 1 });
    else groups.push([{ figure, number: i + 1 }]);
  });
  return groups;
}

export function CaseStudy({ lang, id }: { lang: Locale; id: CaseId }) {
  const c = content[lang];
  const ui = c.caseUi;
  const x = pagesUi[lang].caseStudy;
  const data: CaseData = c.cases[id];
  const h = data.header;
  const nextCase = c.cases[data.next.caseId];
  const index = c.caseOrder.indexOf(id) + 1;
  const bodyId = `${data.slug}-corpo`;

  // Só as figuras que existem: chave de imagem sem arquivo não entra.
  const available = data.figures.filter((f) => f.kind === "code" || figureImages[f.key]);
  // Foco: as capturas vão para a vitrine interativa; só sobra o que ela não mostra.
  const inShowcase = new Set(
    id === "foco-contabilidade" ? focoShowcase.flatMap((t) => t.screens.flatMap((s) => [s.desktop, s.dark, s.mobile])) : [],
  );
  const figures = available.filter((f) => !inShowcase.has(f.key));
  // Foco: a vitrine interativa abre o estudo, logo depois do cabeçalho.
  const lead =
    id === "community-memory" ? (
      <MemoryVisual lang={lang} />
    ) : id === "mapa-de-projeto" ? (
      <MapaVisual lang={lang} />
    ) : null;

  const toc: [CaseSectionKey, boolean][] = [
    ["problem", true],
    ["approach", true],
    ["architecture", true],
    ["decisions", true],
    ["numbers", true],
    ["figures", figures.length > 0 || lead !== null],
    ["notYet", true],
    ["next", true],
  ];
  const sectionId = (key: CaseSectionKey) => `${data.slug}-${key}`;
  const visible = toc.filter(([, show]) => show).map(([key]) => key);
  const section = (key: CaseSectionKey) => ({
    id: sectionId(key),
    number: visible.indexOf(key) + 1,
    label: ui.sections[key],
    reveal: sectionReveal[key],
  });
  const tocItems = visible.map((key) => ({ id: sectionId(key), label: ui.sections[key] }));

  const links: ReactNode[] = h.marginalia.links.map((link) => (
    <SmartLink key={link.href} link={link} className="link-underline text-cyan" />
  ));
  if (h.marginalia.linksNote) links.push(<span key="note" className="text-text-2">{h.marginalia.linksNote}</span>);

  return (
    <article aria-labelledby="estudo-titulo">
      {/* Cabeçalho */}
      <header className={styles.hero}>
        <div aria-hidden="true" className={styles.heroBg}>
          <div className={styles.orbA} />
          <div className={styles.orbB} />
          <div className="absolute inset-x-[-20%] bottom-0 h-[55%] overflow-hidden">
            <div className="grid-floor absolute inset-0" />
          </div>
        </div>
        <span aria-hidden="true" className={`text-outline ${styles.bigNum}`}>
          {String(index).padStart(2, "0")}
        </span>

        <div className="container-page relative">
          <Link
            href={getPath("home", lang)}
            className="btn btn-secondary btn-sm font-mono"
          >
            <span className="text-lime" aria-hidden="true">
              <Arrow dir="left" />
            </span>
            <span className="sr-only">{ui.backToIndex.replace(/^←\s*/, "")}: </span>
            <span aria-hidden="true">{x.backCommand}</span>
          </Link>

          <p className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-label tracking-[0.08em] uppercase md:mt-14">
            <span className="inline-flex items-center gap-2 text-lime">
              <span className="size-2 rounded-full bg-lime shadow-glow-lime animate-pulse-glow" aria-hidden="true" />
              {h.kicker}
            </span>
            <span className="text-text-3" aria-hidden="true">
              {x.caseOf(index, c.caseOrder.length)}
            </span>
          </p>
          <h1 id="estudo-titulo" className="mt-5 max-w-[14ch] text-display font-bold">
            {h.title}
          </h1>
          <p className="mt-8 max-w-measure text-body-lg text-text-2">{h.dek}</p>

          <Marginalia
            label={h.kicker}
            className="mt-12 md:mt-16"
            entries={[
              { term: ui.marginalia.role, value: h.marginalia.role },
              { term: ui.marginalia.period, value: h.marginalia.period },
              { term: ui.marginalia.status, value: h.marginalia.status, live: true },
              { term: ui.marginalia.links, value: links },
              { term: ui.marginalia.stack, value: h.marginalia.stack, chips: true },
            ]}
          />

          {/* Sumário no celular e tablet (no desktop ele fica fixo ao lado). */}
          <nav aria-label={ui.onThisPage} className="mt-10 lg:hidden">
            <p className="label-mono">{ui.onThisPage}</p>
            <ol className="mt-3 flex flex-wrap gap-2">
              {tocItems.map((item, i) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="btn btn-secondary btn-sm"
                  >
                    <span className="font-mono text-label text-violet-text tabular">{String(i + 1).padStart(2, "0")}</span>
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      {id === "foco-contabilidade" ? (
        <div className="container-page pt-10 pb-16 md:pt-14 md:pb-24">
          <FocoShowcase lang={lang} id="vitrine-foco-estudo" />
        </div>
      ) : null}

      <div className="container-page grid gap-x-16 overflow-x-clip lg:grid-cols-[12.5rem_minmax(0,1fr)] xl:gap-x-24">
        <aside className="hidden lg:block">
          <CaseToc label={ui.onThisPage} progressLabel={x.progress} items={tocItems} targetId={bodyId} />
        </aside>

        <div id={bodyId} className="min-w-0 max-w-[58rem]">
          <CaseSection {...section("problem")}>
            <div className="max-w-measure space-y-5 text-body-lg text-text-2 [&>p:first-child]:text-text">
              {data.problem.map((p) => (
                <p key={p}>
                  <Rich text={p} />
                </p>
              ))}
            </div>
          </CaseSection>

          <CaseSection {...section("approach")}>
            <Paragraphs items={data.approach} />
          </CaseSection>

          <CaseSection {...section("architecture")}>
            <p className="max-w-measure text-body-lg text-text-2">{data.architecture.intro}</p>
            {/*
              Telas ≥ 1280: o diagrama ocupa a largura toda do container (passa por cima
              da coluna do sumário, com fundo opaco) e cabe inteiro, sem rolagem.
            */}
            <div className="relative z-[2] mt-10 bg-bg xl:-ml-[18.5rem] xl:w-[calc(100%+18.5rem)]">
              <Diagram
                architecture={data.architecture}
                id={`${data.slug}-diagrama`}
                number={1}
                labels={{ diagram: ui.diagramLabel, connections: ui.diagramConnections, description: ui.diagramDescription }}
              />
            </div>
            <ul className="mt-10 max-w-measure space-y-3 text-small text-text-2">
              {data.architecture.notes.map((n) => (
                <li key={n} className="grid grid-cols-[1.25rem_minmax(0,1fr)]">
                  <span aria-hidden="true" className="font-mono text-cyan">
                    ▸
                  </span>
                  <span>
                    <Rich text={n} />
                  </span>
                </li>
              ))}
            </ul>
          </CaseSection>

          <CaseSection {...section("decisions")}>
            <div className="space-y-6">
              {data.decisions.map((d, i) => (
                <Reveal key={d.id} variant={i % 2 ? "right" : "left"} amount={0.15}>
                  <Adr
                    decision={d}
                    number={`ADR-${String(i + 1).padStart(2, "0")}`}
                    labels={ui.decision}
                    commitLabel={x.adrCommit}
                    filesLabel={x.filesChanged}
                  />
                </Reveal>
              ))}
            </div>
          </CaseSection>

          <CaseSection {...section("numbers")}>
            {data.numbersNote ? (
              <p className="mb-8 max-w-measure border-l-2 border-violet pl-4 text-small text-text-2">{data.numbersNote}</p>
            ) : null}
            <NumberRow metrics={data.numbers} methodLabel={ui.metric.method} moreLabel={ui.metric.more} lang={lang} />
            {data.table ? <DataTableView table={data.table} label={ui.tableLabel} id={`${data.slug}-tabela`} /> : null}
          </CaseSection>

          {figures.length || lead ? (
            <CaseSection {...section("figures")}>
              <div className="space-y-14">
                {lead}
                {figureGroups(figures).map((group) => (
                  <div key={group[0]!.figure.key} className="flex flex-wrap items-start gap-x-8 gap-y-12">
                    {group.map(({ figure, number }) => (
                      <Figure
                        key={figure.key}
                        figure={figure}
                        number={number}
                        label={ui.figureLabel}
                        lang={lang}
                        zoomLabels={{ zoom: x.zoom, close: x.close }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </CaseSection>
          ) : null}

          <CaseSection {...section("notYet")}>
            <ul className="space-y-2">
              {data.notYet.map((n) => (
                <li
                  key={n}
                  className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 rounded-card border border-dashed border-magenta/35 bg-magenta/[0.03] px-4 py-3.5 transition-colors hover:border-magenta/70"
                >
                  <span aria-hidden="true" className="pt-[0.15em] font-mono text-small text-magenta">
                    [ ]
                  </span>
                  <span className="text-text-2">
                    <span className="sr-only">{x.pending}: </span>
                    {n}
                  </span>
                </li>
              ))}
            </ul>
          </CaseSection>

          <CaseSection {...section("next")}>
            <SpotlightCard color="var(--lime)" className="group relative overflow-hidden rounded-panel gradient-border animate-gradient-pan">
              <Link
                href={getPath(data.next.caseId, lang)}
                aria-label={`${x.readNext}: ${nextCase.header.title}`}
                className="relative flex flex-col gap-6 p-7 md:flex-row md:items-end md:justify-between md:p-10"
              >
                <span>
                  <span className="label-mono text-lime">{data.next.label}</span>
                  <span className="mt-3 block font-display text-h1 font-bold">
                    {nextCase.header.title}
                  </span>
                  {data.next.title !== nextCase.header.title ? (
                    <span className="mt-3 block max-w-measure text-small text-text-2">{data.next.title}</span>
                  ) : (
                    <span className="mt-3 block max-w-measure text-small text-text-2">{firstSentence(nextCase.header.dek)}</span>
                  )}
                </span>
                <Magnetic strength={0.4}>
                  <span
                    aria-hidden="true"
                    className="flex size-16 items-center justify-center rounded-full border border-border-strong bg-bg text-h2 text-lime transition-[transform,box-shadow,border-color] duration-300 group-hover:border-lime group-hover:shadow-glow-lime md:size-20"
                  >
                    <Arrow size={28} />
                  </span>
                </Magnetic>
              </Link>
            </SpotlightCard>
          </CaseSection>
        </div>
      </div>
    </article>
  );
}

function DataTableView({ table, label, id }: { table: NonNullable<CaseData["table"]>; label: string; id: string }) {
  const numeric = (i: number) => i >= 2;
  const ratios = table.rows.map((r) => (r.values ? r.values.without / Math.max(1, r.values.with) : 0));
  const maxLog = Math.log10(Math.max(...ratios, 10));
  const reductionCol = table.columns.length >= 5 ? 4 : -1;

  return (
    <div className="mt-16">
      <p id={`${id}-legenda`} className="mb-4 max-w-measure text-small text-text-2">
        <span className="font-mono text-label tracking-[0.08em] text-cyan uppercase">{label} 01</span>
        <span aria-hidden="true" className="text-text-3">
          {" // "}
        </span>
        {table.caption}
      </p>
      <div
        className="overflow-x-auto rounded-card border border-border bg-bg-2/80"
        tabIndex={0}
        role="group"
        aria-labelledby={`${id}-legenda`}
      >
        <table className="w-full min-w-[44rem] border-collapse text-small" aria-labelledby={`${id}-legenda`}>
          <thead>
            <tr className="bg-surface/80">
              {table.columns.map((col, i) => (
                <th
                  key={col}
                  scope="col"
                  className={`border-b border-border px-4 py-3 font-mono text-label font-medium tracking-[0.06em] whitespace-nowrap text-text-3 uppercase ${numeric(i) ? "text-right" : "text-left"}`}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, r) => {
              const total = r === table.rows.length - 1;
              return (
                <tr
                  key={r}
                  className={
                    total
                      ? "bg-violet/[0.1] font-semibold text-text"
                      : "text-text-2 transition-colors duration-150 hover:bg-cyan/[0.05] hover:text-text"
                  }
                >
                  {row.cells.map((cell, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="border-b border-border/60 px-4 py-2.5 text-left font-medium whitespace-nowrap text-text">
                        {cell}
                      </th>
                    ) : (
                      <td
                        key={i}
                        className={`border-b border-border/60 px-4 py-2.5 ${numeric(i) ? "text-right font-mono text-[0.8125rem] tabular whitespace-nowrap" : ""} ${i === 3 ? "text-lime" : ""}`}
                      >
                        {i === reductionCol && ratios[r] ? (
                          <span className="inline-flex items-center justify-end gap-3">
                            <span aria-hidden="true" className="relative h-1.5 w-20 overflow-hidden rounded-full bg-border">
                              <span
                                className="absolute inset-y-0 left-0 rounded-full gradient-bg"
                                style={{ width: `${Math.max(4, (Math.log10(ratios[r]!) / maxLog) * 100)}%` }}
                              />
                            </span>
                            {cell}
                          </span>
                        ) : (
                          cell
                        )}
                      </td>
                    ),
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-measure font-mono text-label leading-relaxed text-text-3">{table.note}</p>
    </div>
  );
}
