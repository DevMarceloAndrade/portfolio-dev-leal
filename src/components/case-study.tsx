import Link from "next/link";
import type { ReactNode } from "react";
import { content } from "@/content";
import { figureImages } from "@/content/figures";
import type { CaseId, CaseStudy as CaseData, Figure as FigureData, Paragraph } from "@/content/types";
import { getPath, type Locale } from "@/lib/i18n";
import { Adr } from "./adr";
import { Diagram } from "./diagram";
import { Figure } from "./figure";
import { Marginalia } from "./marginalia";
import { NumberRow } from "./number-row";
import { Rich, SmartLink } from "./smart-link";

type CaseSectionKey = keyof (typeof content)["pt"]["caseUi"]["sections"];

/**
 * Seção do estudo: título na coluna de texto, numerado como o "Nesta página".
 * A margem não repete o título: fica para o conteúdo de cada seção (notas da
 * abordagem, número e evidência dos ADRs, valores medidos, legendas).
 */
function CaseSection({
  id,
  number,
  label,
  children,
  wide,
  bare,
}: {
  id: string;
  number: number;
  label: string;
  children?: ReactNode;
  /** Conteúdo que usa a coluna larga (diagrama, figuras, tabela). */
  wide?: ReactNode;
  /** Itens que já se posicionam na grade (linhas com nota de margem). */
  bare?: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="case-section">
      <div className="grid-page gap-y-6">
        <h2 id={`${id}-titulo`} className="col-text case-h2 lg:col-start-4">
          <span className="case-h2-number" aria-hidden="true">
            {number}
          </span>
          {label}
        </h2>
        {children ? <div className="col-text space-y-5">{children}</div> : null}
        {bare}
        {wide}
      </div>
    </section>
  );
}

/** Parágrafos com cabeça embutida em destaque e nota curta na margem. */
function Paragraphs({ items }: { items: Paragraph[] }) {
  return (
    <div className="row-sub gap-y-5">
      {items.map((item) => {
        if (typeof item === "string") {
          return (
            <p key={item} className="col-text">
              <Rich text={item} />
            </p>
          );
        }
        return (
          <div key={item.head ?? item.text} className="row-sub gap-y-1">
            {item.note ? <p className="col-margin para-note">{item.note}</p> : null}
            <p className="col-text lg:col-start-4">
              {item.head ? (
                <>
                  <strong className="para-head">{item.head}</strong>{" "}
                </>
              ) : null}
              <Rich text={item.text} />
            </p>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Agrupa capturas pequenas seguidas (compact, phone, small) numa linha. Na
 * linha, as imagens se alinham pela base e as legendas começam todas na mesma
 * altura; as demais figuras ficam sozinhas.
 */
function figureRows(figures: FigureData[]) {
  const rows: { figure: FigureData; number: number }[][] = [];
  figures.forEach((figure, i) => {
    const img = figure.kind === "image" ? figureImages[figure.key] : undefined;
    const small = Boolean(img && img.display !== "wide" && img.display !== "natural");
    const last = rows.at(-1);
    const lastSmall = last?.every(({ figure: f }) => f.kind === "image" && !["wide", "natural"].includes(figureImages[f.key]?.display ?? "wide"));
    if (small && last && lastSmall) last.push({ figure, number: i + 1 });
    else rows.push([{ figure, number: i + 1 }]);
  });
  return rows;
}

export function CaseStudy({ lang, id }: { lang: Locale; id: CaseId }) {
  const c = content[lang];
  const ui = c.caseUi;
  const data: CaseData = c.cases[id];
  const h = data.header;
  const nextCase = c.cases[data.next.caseId];

  // Só as figuras que existem: chave de imagem sem arquivo não entra.
  const figures = data.figures.filter((f) => f.kind === "code" || figureImages[f.key]);

  const toc: [CaseSectionKey, boolean][] = [
    ["problem", true],
    ["approach", true],
    ["architecture", true],
    ["decisions", true],
    ["numbers", true],
    ["figures", figures.length > 0],
    ["notYet", true],
    ["next", true],
  ];
  const sectionId = (key: CaseSectionKey) => `${data.slug}-${key}`;
  const visible = toc.filter(([, show]) => show).map(([key]) => key);
  const num = (key: CaseSectionKey) => visible.indexOf(key) + 1;
  const section = (key: CaseSectionKey) => ({ id: sectionId(key), number: num(key), label: ui.sections[key] });
  const marginaliaLinks = h.marginalia.links.length
    ? h.marginalia.links.map((link) => <SmartLink key={link.href} link={link} />)
    : [];
  if (h.marginalia.linksNote) marginaliaLinks.push(<span key="note" className="text-annotation">{h.marginalia.linksNote}</span>);

  return (
    <article aria-labelledby="estudo-titulo">
      {/* Cabeçalho do estudo */}
      <header className="case-header">
        {/* Ordem no celular: rótulo, título, abertura, metadados, índice. No desktop os metadados vão para a margem. */}
        <div className="grid-page gap-y-6 lg:gap-y-0">
          <p className="col-full text-small lg:pb-8">
            <Link href={getPath("home", lang)} className="back-link">
              {ui.backToIndex}
            </Link>
          </p>

          <div className="col-text lg:row-start-2">
            <p className="label-meta">{h.kicker}</p>
            <h1 id="estudo-titulo" className="mt-2 text-h1">
              {h.title}
            </h1>
            <p className="mt-6 text-body-lg">{h.dek}</p>
          </div>

          <Marginalia
            label={h.kicker}
            className="lg:row-span-2 lg:row-start-2"
            entries={[
              { term: ui.marginalia.role, value: h.marginalia.role },
              { term: ui.marginalia.period, value: h.marginalia.period },
              { term: ui.marginalia.status, value: h.marginalia.status },
              { term: ui.marginalia.stack, value: h.marginalia.stack },
              { term: ui.marginalia.links, value: marginaliaLinks },
            ]}
          />

          <nav aria-label={ui.onThisPage} className="col-text rule-top pt-4 lg:row-start-3 lg:mt-8">
            <p className="label-meta">{ui.onThisPage}</p>
            <ol className="toc mt-2">
              {visible.map((key) => (
                <li key={key}>
                  <a href={`#${sectionId(key)}`}>{ui.sections[key]}</a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      <CaseSection {...section("problem")}>
        {data.problem.map((p) => (
          <p key={p}>
            <Rich text={p} />
          </p>
        ))}
      </CaseSection>

      <CaseSection {...section("approach")} bare={<Paragraphs items={data.approach} />} />

      <CaseSection
        {...section("architecture")}
        wide={
          <>
            <Diagram
              architecture={data.architecture}
              id={`${data.slug}-diagrama`}
              number={1}
              labels={{ diagram: ui.diagramLabel, connections: ui.diagramConnections, description: ui.diagramDescription }}
            />
            <ul className="col-text list-dash space-y-2 text-small">
              {data.architecture.notes.map((n) => (
                <li key={n}>
                  <Rich text={n} />
                </li>
              ))}
            </ul>
          </>
        }
      >
        <p>{data.architecture.intro}</p>
      </CaseSection>

      <CaseSection
        {...section("decisions")}
        bare={
          <div className="row-sub adr-list">
            {data.decisions.map((d, i) => (
              <Adr key={d.id} decision={d} number={`ADR-${String(i + 1).padStart(2, "0")}`} labels={ui.decision} />
            ))}
          </div>
        }
      />

      <CaseSection
        {...section("numbers")}
        bare={
          <div className="row-sub">
            <NumberRow metrics={data.numbers} methodLabel={ui.metric.method} moreLabel={ui.metric.more} />
          </div>
        }
        wide={data.table ? <DataTableView table={data.table} label={ui.tableLabel} id={`${data.slug}-tabela`} /> : null}
      >
        {data.numbersNote ? <p className="text-annotation">{data.numbersNote}</p> : null}
      </CaseSection>

      {figures.length ? (
        <CaseSection
          {...section("figures")}
          bare={
            <div className="row-sub figure-list">
              {figureRows(figures).map((row) =>
                row.length > 1 ? (
                  <div key={row[0]!.figure.key} className="col-wide figure-row">
                    {row.map(({ figure, number }) => (
                      <Figure key={figure.key} figure={figure} number={number} label={ui.figureLabel} lang={lang} />
                    ))}
                  </div>
                ) : (
                  <Figure
                    key={row[0]!.figure.key}
                    figure={row[0]!.figure}
                    number={row[0]!.number}
                    label={ui.figureLabel}
                    lang={lang}
                    captionInMargin
                  />
                ),
              )}
            </div>
          }
        />
      ) : null}

      <CaseSection {...section("notYet")}>
        <ul className="list-dash space-y-2">
          {data.notYet.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </CaseSection>

      <CaseSection {...section("next")}>
        <p className="next-case">
          <span className="label-meta">{data.next.label}</span>
          <Link href={getPath(data.next.caseId, lang)} className="text-h2 font-serif">
            {nextCase.header.title}
          </Link>
        </p>
      </CaseSection>
    </article>
  );
}

function DataTableView({ table, label, id }: { table: NonNullable<CaseData["table"]>; label: string; id: string }) {
  const numeric = (i: number) => i >= 2;
  return (
    <div className="col-wide">
      {/* Legenda fora da área rolável, para não ser cortada no celular. */}
      <p id={`${id}-legenda`} className="mb-3 max-w-measure text-small text-annotation">
        <span className="font-mono text-meta-lg uppercase tracking-label text-ink">{label} 1</span>
        <span aria-hidden="true"> — </span>
        {table.caption}
      </p>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-labelledby={`${id}-legenda`}>
        <table className="data-table" aria-labelledby={`${id}-legenda`}>
          <thead>
            <tr>
              {table.columns.map((col, i) => (
                <th key={col} scope="col" className={numeric(i) ? "text-right" : ""}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, r) => {
              const total = r === table.rows.length - 1;
              return (
                <tr key={r} className={total ? "is-total" : ""}>
                  {row.cells.map((cell, i) =>
                    i === 0 ? (
                      <th key={i} scope="row">
                        {cell}
                      </th>
                    ) : (
                      <td key={i} className={numeric(i) ? "text-right tabular" : ""}>
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-measure text-small text-annotation">{table.note}</p>
    </div>
  );
}
