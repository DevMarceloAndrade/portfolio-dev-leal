import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { content } from "@/content";
import { figureImages } from "@/content/figures";
import { pagesUi } from "@/content/pages-ui";
import { seo } from "@/content/seo";
import type { CaseId, CaseStudy as CaseData, Figure as FigureData, Paragraph } from "@/content/types";
import { getPath, type Locale } from "@/lib/i18n";
import { Adr } from "./adr";
import { CaseGraph } from "./case-graph";
import { CaseToc } from "./case-toc";
import { Diagram } from "./diagram";
import { Figure, figureDisplay } from "./figure";
import { IntentLink } from "./intent-link";
import { FocoShowcase } from "./showcase/foco-showcase";
import { MapaVisual, MemoryVisual } from "./showcase/case-visuals";
import { EcosystemHero } from "./showcase/ecosystem-hero";
import { focoShowcase } from "@/content/showcase";
import { Magnetic, PanBorder, Reveal, SpotlightCard, type RevealVariant } from "./fx";
import { Marginalia } from "./marginalia";
import { NumberRow } from "./number-row";
import { SectionHeading } from "./section-heading";
import { Rich, SmartLink } from "./smart-link";
import styles from "./case-study.module.css";
import { Arrow } from "@/components/icons";

/** Quantos ADRs abrem por inteiro; os demais ficam numa linha cada, expansíveis. */
const OPEN_ADRS = 2;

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

/**
 * Altura do CONTEÚDO de cada seção (sem o padding, que o size containment soma por cima),
 * medida a 1440/1024, 768 e 390 px (PT), para o content-visibility: abaixo da primeira
 * seção, o navegador pula estilo, layout e pintura até a seção chegar perto da tela, como
 * na home. O número é só a estimativa inicial (`auto` guarda o tamanho real).
 */
const CV_H: Partial<Record<CaseId, Partial<Record<CaseSectionKey, [number, number, number]>>>> = {
  "foco-contabilidade": { approach: [1010, 1040, 1640], architecture: [1180, 1135, 2120], decisions: [905, 940, 1325], numbers: [1615, 1645, 2570], next: [465, 430, 500] },
  "community-memory": { approach: [2115, 2230, 3325], architecture: [1265, 1215, 2615], decisions: [1000, 1050, 1480], numbers: [2360, 2385, 3355], figures: [2325, 2255, 2595], next: [405, 385, 500] },
  "mapa-de-projeto": { approach: [1295, 1385, 2300], architecture: [985, 960, 2085], decisions: [860, 895, 1200], numbers: [3230, 3575, 4470], figures: [1540, 1585, 2080], next: [430, 430, 525] },
};

function CaseSection({
  id,
  number,
  label,
  reveal,
  cv,
  children,
}: {
  id: string;
  number: number;
  label: string;
  reveal: RevealVariant;
  /** Altura estimada [desktop, celular]: liga o content-visibility da seção. */
  cv?: [number, number, number];
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className={`scroll-mt-[calc(var(--header-h)+1.5rem)] border-t border-border py-16 first:border-t-0 first:pt-4 md:py-24 lg:first:pt-6 ${cv ? "cv-auto" : ""}`}
      style={cv ? ({ "--cv-h": `${cv[0]}px`, "--cv-h-t": `${cv[1]}px`, "--cv-h-m": `${cv[2]}px` } as CSSProperties) : undefined}
    >
      {/* Só o título entra animado (com a variação da seção). O corpo aparecia por um
          Reveal próprio, mas cada bloco animado virava uma camada rasterizada inteira no
          quadro em que entrava: era a maior parte dos quadros > 50 ms na rolagem do estudo. */}
      <Reveal variant={reveal} duration={0.6} amount={0.2}>
        <SectionHeading label={`[${String(number).padStart(2, "0")}]`} title={label} titleId={`${id}-titulo`} size="h1" />
      </Reveal>
      <div className="mt-10 md:mt-12">{children}</div>
    </section>
  );
}

type ParagraphObj = { head?: string; text: string; note?: string; more?: string; layer?: string; stage?: number };

function toObj(item: Paragraph): ParagraphObj {
  return typeof item === "string" ? { text: item } : item;
}

/**
 * Um cartão da abordagem: número, título, 2–3 linhas, nota em mono e o detalhe
 * recolhido. Sob um subtítulo numerado (camada ou marco), o cartão vai sem número
 * próprio: uma numeração só, a do grupo.
 */
function ParagraphCard({
  item,
  n,
  moreLabel,
  compact = false,
  className = "",
}: {
  item: ParagraphObj;
  n?: number;
  moreLabel?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <li
      className={`group grid gap-x-5 gap-y-2 rounded-md border border-border bg-surface/40 p-5 transition-[border-color,background-color] duration-300 hover:border-violet/50 hover:bg-surface/80 md:p-6 ${compact ? "content-start" : "sm:grid-cols-[2.5rem_minmax(0,1fr)]"} ${className}`}
    >
      {n !== undefined ? (
        <span aria-hidden="true" className="font-mono text-small text-violet-text tabular transition-colors group-hover:text-lime">
          {String(n).padStart(2, "0")}
        </span>
      ) : null}
      <div className="min-w-0">
        <p className="text-text-2">
          {item.head ? (
            <>
              <strong className="font-semibold text-text">{item.head}</strong>{" "}
            </>
          ) : null}
          <Rich text={item.text} />
        </p>
        {item.note ? (
          <p className="mt-3 font-mono text-label text-cyan">
            <span aria-hidden="true" className="text-text-3">
              {"// "}
            </span>
            {item.note}
          </p>
        ) : null}
        {item.more ? (
          <details className={`${styles.more} mt-3`}>
            <summary className="inline-flex min-h-9 cursor-pointer items-center gap-2 font-mono text-small text-text-2 hover:text-text">
              <span aria-hidden="true" className={styles.moreChev}>
                ›
              </span>
              {moreLabel}
              {item.head ? <span className="sr-only">: {item.head}</span> : null}
            </summary>
            <p className="mt-2 text-small text-text-2">
              <Rich text={item.more} />
            </p>
          </details>
        ) : null}
      </div>
    </li>
  );
}

/**
 * Abordagem: blocos numerados. Quando os parágrafos têm camada, cada camada
 * abre com um subtítulo e um fio, e os cartões vão em duas colunas.
 */
function Paragraphs({ items, moreLabel }: { items: Paragraph[]; moreLabel?: string }) {
  const objs = items.map(toObj);
  if (!objs.some((o) => o.layer)) {
    return (
      <ol className="space-y-3">
        {objs.map((item, i) => (
          <ParagraphCard key={item.text} item={item} n={i + 1} moreLabel={moreLabel} />
        ))}
      </ol>
    );
  }
  const groups: { layer: string; items: { item: ParagraphObj }[] }[] = [];
  objs.forEach((item) => {
    const layer = item.layer ?? "";
    const last = groups.at(-1);
    if (last && last.layer === layer) last.items.push({ item });
    else groups.push({ layer, items: [{ item }] });
  });
  return (
    <div className="space-y-10">
      {groups.map((g, gi) => (
        <div key={g.layer}>
          <h3 className="flex items-center gap-3 font-mono text-label tracking-[0.05em] uppercase">
            <span className="text-text-3 tabular">{String(gi + 1).padStart(2, "0")}</span>
            <span className="text-violet-text">{g.layer}</span>
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </h3>
          <ol className="mt-4 grid gap-3 md:grid-cols-2">
            {g.items.map(({ item }) => (
              <ParagraphCard key={item.text} item={item} moreLabel={moreLabel} compact />
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/**
 * Régua de evolução: marcos em ordem, ligados por um fio (vertical no celular).
 * Com `anchor`, cada marco é um link para o grupo de cartões dele, logo abaixo.
 */
function EvolutionRuler({ evolution, anchor }: { evolution: NonNullable<CaseData["evolution"]>; anchor?: (i: number) => string }) {
  const last = evolution.steps.length - 1;
  return (
    <figure className="mb-12">
      <figcaption className="label-mono text-text-2">{evolution.title}</figcaption>
      <ol className={`${styles.evo} mt-5`}>
        {evolution.steps.map((st, i) => {
          const body = (
            <>
              <span aria-hidden="true" className={styles.evoDot} />
              <span className={`block font-display text-[1.0625rem] leading-tight font-semibold ${i === last ? "text-lime" : "text-text"}`}>
                {anchor ? <span className="mr-1.5 font-mono text-[0.75rem] font-normal text-violet-text tabular">{String(i + 1).padStart(2, "0")}</span> : null}
                <span className={anchor ? styles.evoLabel : undefined}>{st.label}</span>
                {/* Com âncora, a seta diz que o marco leva ao grupo de cartões dele, logo abaixo. */}
                {anchor ? (
                  <span aria-hidden="true" className="ml-1.5 font-mono text-[0.8125rem] font-normal text-cyan">
                    ↓
                  </span>
                ) : null}
              </span>
              {st.sub ? <span className="mt-1 block font-mono text-[0.75rem] text-text-3">{st.sub}</span> : null}
            </>
          );
          return (
            <li key={st.label} className={styles.evoStep} data-last={i === last || undefined}>
              {anchor ? (
                <a href={`#${anchor(i)}`} className={styles.evoLink}>
                  {body}
                </a>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

/**
 * Abordagem presa à régua: em vez de uma grade solta, os cartões ficam sob o
 * marco a que pertencem, num fio vertical que continua a régua de cima.
 */
function StagedApproach({
  items,
  evolution,
  anchor,
  moreLabel,
}: {
  items: Paragraph[];
  evolution: NonNullable<CaseData["evolution"]>;
  anchor: (i: number) => string;
  moreLabel?: string;
}) {
  const objs = items.map(toObj);
  const last = evolution.steps.length - 1;
  return (
    <ol className={styles.stages}>
      {evolution.steps.map((st, si) => {
        const cards = objs.filter((item) => item.stage === si).map((item) => ({ item }));
        if (!cards.length) return null;
        return (
          <li key={st.label} id={anchor(si)} className={`${styles.stage} scroll-mt-[calc(var(--header-h)+1.5rem)]`} data-last={si === last || undefined}>
            <span aria-hidden="true" className={styles.stageDot} />
            <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-label text-violet-text tabular">{String(si + 1).padStart(2, "0")}</span>
              <span className={`font-display text-[1.25rem] leading-tight font-semibold ${si === last ? "text-lime" : "text-text"}`}>{st.label}</span>
              {st.sub ? <span className="font-mono text-[0.75rem] text-text-3">{st.sub}</span> : null}
            </h3>
            {/* Grade de 2 colunas. Marco de cartão único: o cartão atravessa as duas colunas com
                medida de leitura (~44rem), em vez de meia grade vazia ao lado (lia como conteúdo
                que não carregou). */}
            <ol className="mt-4 grid gap-3 md:grid-cols-2">
              {cards.map(({ item }) => (
                <ParagraphCard
                  key={item.text}
                  item={item}
                  moreLabel={moreLabel}
                  compact
                  className={cards.length === 1 ? "md:col-span-2 md:max-w-[44rem]" : ""}
                />
              ))}
            </ol>
          </li>
        );
      })}
    </ol>
  );
}

/** Régua de números grandes: um número, uma legenda (sem valor composto). */
function HeadlineStats({ headline, methodLabel }: { headline: NonNullable<CaseData["headline"]>; methodLabel: string }) {
  const three = headline.stats.length === 3;
  return (
    <div className="mb-10">
      {/* Três números ficam numa linha só em qualquer largura; quatro viram 2×2 no celular. */}
      <dl className={`grid border-y border-border ${three ? "grid-cols-3" : "grid-cols-2 lg:grid-cols-4"}`}>
        {headline.stats.map((st, i) => (
          <div
            key={st.unit}
            className={
              three
                ? `flex min-w-0 flex-col gap-2 py-6 pr-3 ${i > 0 ? "border-l border-border pl-4 lg:pl-6" : ""}`
                : `flex flex-col gap-2 py-6 pr-4 ${i % 2 ? "pl-5 border-l border-border" : ""} ${i > 0 ? "lg:border-l lg:border-border lg:pl-6" : ""} ${i > 1 ? "border-t border-border lg:border-t-0" : ""}`
            }
          >
            <dt className="font-mono text-[clamp(2.5rem,1.8rem+2.6vw,3.75rem)] leading-none font-bold tracking-[-0.04em] text-text">
              {st.value}
            </dt>
            <dd className="min-w-0">
              <span className="block text-text-2">{st.unit}</span>
              {st.sub ? <span className="mt-1 block font-mono text-[0.75rem] text-text-3">{st.sub}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 font-mono text-label leading-relaxed text-text-3">
        <span className="text-text-3">{"// "}{methodLabel.toLowerCase()}:</span> {headline.method}
      </p>
    </div>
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

  // Ecossistema: o diagrama vivo. Foco e Mapa: a constelação da OG com o nó do estudo aceso
  // (só no desktop; no celular a dobra fica com título e resumo).
  const heroVisual =
    id === "community-memory" ? (
      <div className="mt-10 lg:mt-14">
        <EcosystemHero lang={lang} />
      </div>
    ) : (
      <div className="hidden lg:mt-14 lg:block lg:w-full lg:max-w-[24rem] lg:justify-self-end">
        <CaseGraph
          id={id}
          slug={c.cases[id].slug}
          path={`~/${c.paths.workSegment}/${c.cases[id].slug}`}
          metric={seo[lang].cases[id].ogMetric}
          label={seo[lang].cases[id].ogAlt}
        />
      </div>
    );

  const toc: [CaseSectionKey, boolean][] = [
    ["problem", true],
    ["approach", true],
    ["architecture", true],
    ["decisions", true],
    ["numbers", true],
    ["figures", figures.length > 0 || lead !== null],
    ["notYet", false],
    ["next", true],
  ];
  const sectionId = (key: CaseSectionKey) => `${data.slug}-${key}`;
  const visible = toc.filter(([, show]) => show).map(([key]) => key);
  const section = (key: CaseSectionKey) => ({
    id: sectionId(key),
    number: visible.indexOf(key) + 1,
    label: ui.sections[key],
    reveal: sectionReveal[key],
    // A primeira seção visível fica fora (perto da dobra); as demais com a altura medida.
    // A Arquitetura também fica fora: o content-visibility liga paint containment, que
    // recortava o diagrama no ponto em que ele avança sobre a coluna do sumário.
    cv: visible.indexOf(key) > 0 && key !== "architecture" ? CV_H[id]?.[key] : undefined,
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
        {/* Textura plana e discreta (a grade do Método), sem o piso em perspectiva. */}
        <div aria-hidden="true" className={`${styles.heroBg} grid-bg opacity-60`} />

        <div className="container-page relative">
          <IntentLink
            href={getPath("home", lang)}
            className="btn btn-secondary btn-sm font-mono"
          >
            <span className="text-lime" aria-hidden="true">
              <Arrow dir="left" />
            </span>
            <span className="sr-only">{ui.backToIndex.replace(/^←\s*/, "")}: </span>
            <span aria-hidden="true">{x.backCommand}</span>
          </IntentLink>

          <div className={heroVisual ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-center lg:gap-x-12" : undefined}>
          <div className="min-w-0">
          <p className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-label tracking-[0.05em] uppercase md:mt-14">
            <span className="text-lime">{h.kicker}</span>
            <span className="text-text-3" aria-hidden="true">
              {x.caseOf(index, c.caseOrder.length)}
            </span>
          </p>
          <h1 id="estudo-titulo" className="mt-5 max-w-[14ch] text-display font-bold">
            {h.title}
          </h1>
          {/* A 1ª frase em destaque: o resto do resumo lê como apoio (no celular a dobra não
              fica um bloco único de texto). */}
          <p className="mt-6 max-w-measure text-[1.0625rem]/[1.55] text-text-2 sm:mt-8 sm:text-body-lg">
            {(() => {
              const cut = h.dek.search(/[.:]\s/);
              if (cut < 0) return h.dek;
              return (
                <>
                  <span className="text-text">{h.dek.slice(0, cut + 1)}</span>
                  {h.dek.slice(cut + 1)}
                </>
              );
            })()}
          </p>
          </div>
          {heroVisual}
          </div>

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
            {data.evolution && data.approach.some((p) => typeof p !== "string" && p.stage !== undefined) ? (
              <>
                <EvolutionRuler evolution={data.evolution} anchor={(i) => `${data.slug}-marco-${i + 1}`} />
                <StagedApproach
                  items={data.approach}
                  evolution={data.evolution}
                  anchor={(i) => `${data.slug}-marco-${i + 1}`}
                  moreLabel={data.approachMore}
                />
              </>
            ) : (
              <>
                {data.evolution ? <EvolutionRuler evolution={data.evolution} /> : null}
                <Paragraphs items={data.approach} moreLabel={data.approachMore} />
              </>
            )}
          </CaseSection>

          <CaseSection {...section("architecture")}>
            <p className="max-w-measure text-body-lg text-text-2">{data.architecture.intro}</p>
            {/*
              Telas ≥ 1024 (com a coluna do sumário): o diagrama ocupa a largura toda do
              container (passa por cima do sumário, com fundo opaco) e cabe inteiro, sem
              rolagem. O recuo é a coluna do sumário mais o vão: 12,5 + 4 rem (lg), 12,5 + 6 rem (xl).
            */}
            <div className="relative z-[2] mt-10 bg-bg lg:-ml-[16.5rem] lg:w-[calc(100%+16.5rem)] xl:-ml-[18.5rem] xl:w-[calc(100%+18.5rem)]">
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
            {/* As duas primeiras decisões abertas; as demais como `git log --oneline`, expansíveis. */}
            <div className="space-y-6">
              {data.decisions.slice(0, OPEN_ADRS).map((d, i) => (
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
            {data.decisions.length > OPEN_ADRS ? (
              <Reveal variant="up" amount={0.15} className="mt-10">
                <p className="font-mono text-label text-text-3">
                  <span aria-hidden="true" className="text-lime">
                    ${" "}
                  </span>
                  <span aria-hidden="true">git log --oneline · </span>
                  {x.adrLog(data.decisions.length - OPEN_ADRS)}
                </p>
                {/* Log com fios entre as linhas, não caixas empilhadas. */}
                <div className="mt-4 divide-y divide-border border-y border-border">
                  {data.decisions.slice(OPEN_ADRS).map((d, j) => (
                    <Adr
                      key={d.id}
                      decision={d}
                      number={`ADR-${String(OPEN_ADRS + j + 1).padStart(2, "0")}`}
                      labels={ui.decision}
                      commitLabel={x.adrCommit}
                      filesLabel={x.filesChanged}
                      collapsed
                    />
                  ))}
                </div>
              </Reveal>
            ) : null}
          </CaseSection>

          <CaseSection {...section("numbers")}>
            {data.numbersNote ? (
              <p className="mb-8 max-w-measure border-l-2 border-violet pl-4 text-small text-text-2">{data.numbersNote}</p>
            ) : null}
            {data.headline ? <HeadlineStats headline={data.headline} methodLabel={ui.metric.method} /> : null}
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

          <CaseSection {...section("next")}>
            <SpotlightCard color="var(--lime)" className="group relative overflow-clip rounded-lg border border-border-strong bg-surface [overflow-clip-margin:1px]">
              <PanBorder />
              <Link
                href={getPath(data.next.caseId, lang)}
                // Nome acessível = texto visível (rótulo, título, subtítulo): WCAG 2.5.3, quem
                // fala o que vê na tela aciona o link por voz.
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
                    className="flex size-16 items-center justify-center rounded-sm border border-border-strong bg-bg text-h2 text-lime transition-[transform,border-color] duration-300 group-hover:border-lime md:size-20"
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
        <span className="font-mono text-label tracking-[0.05em] text-cyan uppercase">{label} 01</span>
        <span aria-hidden="true" className="text-text-3">
          {" // "}
        </span>
        {table.caption}
      </p>
      {/* No celular: a 1ª coluna fica presa ao rolar e uma sombra na borda direita avisa que
          há mais tabela (some no fim da rolagem, via scroll-timeline). */}
      <div className={styles.tableWrap}>
      <div
        className={`${styles.tableScroll} overflow-x-auto rounded-md border border-border bg-bg-2/80`}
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
                  className={`border-b border-border px-4 py-3 font-mono text-label font-medium tracking-[0.06em] whitespace-nowrap text-text-3 uppercase ${numeric(i) ? "text-right" : "text-left"} ${i === 0 ? styles.stickyCol : ""}`}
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
                      <th key={i} scope="row" className={`${styles.stickyCol} border-b border-border/60 px-4 py-2.5 text-left font-medium whitespace-nowrap text-text`}>
                        {cell}
                      </th>
                    ) : (
                      <td
                        key={i}
                        className={`border-b border-border/60 px-4 py-2.5 ${numeric(i) ? "text-right font-mono text-[0.8125rem] tabular whitespace-nowrap" : ""} ${i === 3 ? "text-lime" : ""}`}
                      >
                        {i === reductionCol && ratios[r] ? (
                          <span className="inline-flex items-center justify-end gap-3">
                            <span aria-hidden="true" className="relative h-1.5 w-20 overflow-hidden bg-border">
                              <span
                                className="absolute inset-y-0 left-0 bg-lime"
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
      <span aria-hidden="true" className={styles.tableFade} />
      </div>
      <p className="mt-3 max-w-measure font-mono text-label leading-relaxed text-text-3">{table.note}</p>
    </div>
  );
}
