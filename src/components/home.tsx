import Link from "next/link";
import { Fragment } from "react";
import { content } from "@/content";
import benchmark from "@/content/map/benchmark.json";
import mapIndex from "@/content/map/index.json";
import type { HomeSectionId, SectionHeading as Heading } from "@/content/types";
import { getPath, type Locale } from "@/lib/i18n";
import { query, type MapRecord } from "@/lib/map/query";
import { ContactForm } from "./contact-form";
import { MapQuery } from "./map-query";
import { MarginNote } from "./number-row";
import { SectionHeading } from "./section-heading";
import { Rich, SmartLink } from "./smart-link";

type Props = { lang: Locale };

function sectionIds(lang: Locale, id: HomeSectionId) {
  const anchor = content[lang].sectionAnchors[id];
  return { anchor, titleId: `${anchor}-titulo` };
}

/*
 * Toda seção da home usa a mesma grade: rótulo "§ N" no topo da margem e, nas
 * linhas seguintes, `row-sub` (subgrid) para que datas, stack e números fiquem
 * na margem ao lado do parágrafo a que se referem. Abaixo de 64rem a margem
 * vira uma linha de metadados acima do bloco.
 */
function Section({
  lang,
  heading,
  children,
  className = "",
}: Props & { heading: Heading; children: React.ReactNode; className?: string }) {
  const { anchor, titleId } = sectionIds(lang, heading.id);
  return (
    <section id={anchor} aria-labelledby={titleId} className={`home-section ${className}`}>
      <div className="grid-page gap-y-6">
        <SectionHeading label={heading.label} title={heading.title} titleId={titleId} intro={heading.intro} />
        {children}
      </div>
    </section>
  );
}

/** Lista curta que não quebra no meio de um item: "TypeScript, NestJS, Next.js". */
function InlineList({ items }: { items: string[] }) {
  return (
    <>
      {items.map((item, i) => (
        <Fragment key={item}>
          <span className="whitespace-nowrap">
            {item}
            {i < items.length - 1 ? "," : ""}
          </span>
          {i < items.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </>
  );
}

/* ------------------------------------------------------------- abertura */

export function Hero({ lang }: Props) {
  const h = content[lang].home.hero;
  const links = [h.links.contact, h.links.linkedin, h.links.github, h.links.cv].filter(
    (l): l is NonNullable<typeof l> => Boolean(l),
  );

  return (
    <section aria-labelledby="abertura" className="hero">
      <div className="grid-page gap-y-8">
        <div className="col-full">
          <h1 id="abertura" className="text-display">
            {h.name}
          </h1>
          <p className="hero-role">{h.role}</p>
        </div>

        <div className="col-margin space-y-3 lg:pt-2">
          <p className="text-small text-ink">{h.current}</p>
          <ul className="space-y-1 font-mono text-meta-lg text-annotation">
            {h.meta.map((m) => (
              <li key={m.join()}>
                <InlineList items={m} />
              </li>
            ))}
          </ul>
        </div>

        <div className="col-text">
          <p className="hero-lede">{h.positioning}</p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
            {links.map((link) => (
              <li key={link.href}>
                <SmartLink link={link} className="hero-link" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------- índice de trabalho */

export function WorkIndex({ lang }: Props) {
  const c = content[lang];
  const w = c.home.work;

  return (
    <Section lang={lang} heading={w.heading}>
      <ol className="row-sub work-index">
        {w.entries.map((entry) => {
          const titleId = `estudo-${entry.caseId}`;
          return (
            <li key={entry.caseId} className="row-sub work-entry" aria-labelledby={titleId}>
              <div className="col-margin work-meta">
                <p className="work-number" aria-hidden="true">
                  {entry.number}
                </p>
                <p className="work-period">{entry.period}</p>
                <p className="work-stack">
                  <InlineList items={entry.tags} />
                </p>
              </div>
              <div className="col-text">
                <h3 id={titleId} className="text-h3">
                  <Link href={getPath(entry.caseId, lang)} className="work-link">
                    {entry.title}
                  </Link>
                </h3>
                <p className="mt-2">{entry.result}</p>
                <p className="mt-2 font-mono text-meta-lg text-annotation">
                  <span className="uppercase tracking-label">{c.caseUi.metric.method}:</span> {entry.resultMethod}
                </p>
                <p className="mt-3">
                  <span aria-hidden="true" className="work-cta">
                    {entry.linkLabel}
                  </span>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

/* ------------------------------------------------------- consulta ao mapa */

export function QueryBlock({ lang }: Props) {
  const c = content[lang];
  const q = c.home.query;
  const { titleId } = sectionIds(lang, "consulta");
  // Os totais exibidos têm de ser os medidos: o build falha se divergirem.
  const t = q.comparison.totals;
  if (
    t.withoutMapTokens !== benchmark.totals.without_map_tokens ||
    t.withMapTokens !== benchmark.totals.with_map_tokens ||
    t.scenarios !== benchmark.scenario_count
  ) {
    throw new Error("Totais da consulta divergem de src/content/map/benchmark.json");
  }
  // Mesmo algoritmo do cliente: o HTML já chega com a primeira consulta respondida.
  const initialResult = query(mapIndex as MapRecord[], q.initialQuery);

  return (
    <Section lang={lang} heading={q.heading} className="query-section">
      <MapQuery strings={q} initialResult={initialResult} numberLocale={c.htmlLang} labelledBy={titleId} />
    </Section>
  );
}

/* ----------------------------------------------------------------- método */

export function Method({ lang }: Props) {
  const c = content[lang];
  const m = c.home.method;
  const methodLabel = c.caseUi.metric.method;
  const steps = m.steps;

  return (
    <Section lang={lang} heading={m.heading}>
      <p className="col-text text-body-lg">{m.lead}</p>

      {/*
        Os passos correm sem buracos na coluna de texto. No desktop, os números
        medidos ficam num bloco único na margem, fixo ao rolar, cada grupo com o
        passo a que pertence. Abaixo de 64rem esse bloco some e cada passo
        mostra os seus números logo depois do texto.
      */}
      <div className="row-sub">
        <aside className="col-margin method-aside hidden lg:row-start-1 lg:block" aria-label={m.notesTitle}>
          <p className="label-meta text-ink">{m.notesTitle}</p>
          {steps.map((step) =>
            step.notes?.length ? (
              <div key={step.number} className="method-aside-group">
                <p className="label-meta">
                  <span className="text-accent">{step.number}</span> · {step.title}
                </p>
                {step.notes.map((n) => (
                  <MarginNote key={n.value} metric={n} methodLabel={methodLabel} />
                ))}
              </div>
            ) : null,
          )}
        </aside>

        <ol className="col-text method-steps lg:row-start-1">
          {steps.map((step) => (
            <li key={step.number} className="method-step">
              <span className="method-number" aria-hidden="true">
                {step.number}
              </span>
              <div className="min-w-0">
                <h3 className="text-h3">{step.title}</h3>
                <p className="mt-2">
                  <Rich text={step.body} />
                </p>
                {step.artifact ? (
                  <p className="mt-2 font-mono text-meta-lg text-annotation">{step.artifact}</p>
                ) : null}
                {step.notes?.length ? (
                  <div className="method-inline-notes lg:hidden">
                    <p className="label-meta text-ink">{m.measuredLabel}</p>
                    <div className="method-inline-grid">
                      {step.notes.map((n) => (
                        <MarginNote key={n.value} metric={n} methodLabel={methodLabel} />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="col-text space-y-10">
        <dl className="space-y-3 rule-top pt-6">
          {m.roles.map((r) => (
            <div key={r.who} className="grid gap-1 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
              <dt className="label-meta pt-[0.3em] text-ink">{r.who}</dt>
              <dd>{r.does}</dd>
            </div>
          ))}
        </dl>

        <div>
          <h3 className="label-meta text-ink">{m.gate.title}</h3>
          <ol className="gate-sequence mt-3">
            {m.gate.sequence.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="mt-4 text-small text-annotation">{m.gate.note}</p>
        </div>
        <p>
          <Rich text={m.evolution} />
        </p>
        <p>
          <SmartLink link={m.caseLink} />
        </p>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------- trajetória */

export function Trajectory({ lang }: Props) {
  const t = content[lang].home.trajectory;

  return (
    <Section lang={lang} heading={t.heading}>
      <ol className="row-sub timeline">
        {t.items.map((item) => (
          <li key={item.id} className="row-sub timeline-item">
            <p className="col-margin margin-date">
              <time dateTime={String(item.startYear)}>{item.period}</time>
            </p>
            <div className="col-text">
              <h3 className="text-h3">
                {item.role}
                {item.org ? <span className="text-annotation">, {item.org}</span> : null}
              </h3>
              <p className="mt-2">{item.summary}</p>
              {item.points.length ? (
                <ul className="mt-3 list-dash space-y-1">
                  {item.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              ) : null}
              {item.link ? (
                <p className="mt-3 text-small">
                  <SmartLink link={item.link} />
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/* ------------------------------------------------------------------ stack */

export function Stack({ lang }: Props) {
  const s = content[lang].home.stack;

  return (
    <Section lang={lang} heading={s.heading}>
      <dl className="row-sub stack-list">
        {s.groups.map((g) => (
          <div key={g.id} className="row-sub stack-row">
            <dt className="col-margin stack-title">{g.title}</dt>
            <dd className="col-text">
              <Rich text={g.body} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="col-text text-small text-annotation">{s.note}</p>
    </Section>
  );
}

/* ---------------------------------------------------------------- arquivo */

export function ArchiveList({ lang }: Props) {
  const a = content[lang].home.archive;

  return (
    <Section lang={lang} heading={a.heading} className="archive-section">
      <ul className="row-sub">
        {a.items.map((item) => (
          <li key={item.id} className="row-sub archive-item">
            <div className="col-margin">
              <p className="margin-date">{item.period}</p>
              <p className="mt-1 font-mono text-meta text-annotation">
                <InlineList items={item.stack} />
              </p>
            </div>
            <div className="col-text">
              <h3 className="font-sans text-body font-medium tracking-normal">{item.title}</h3>
              <p className="mt-1 text-small">{item.line}</p>
              {item.links.length ? (
                <ul className="mt-2 flex flex-wrap gap-x-5 text-small">
                  {item.links.map((link) => (
                    <li key={link.href}>
                      <SmartLink link={link} />
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <p className="col-text text-small text-annotation">{a.note}</p>
    </Section>
  );
}

/* ----------------------------------------------------------------- contato */

export function Contact({ lang }: Props) {
  const c = content[lang].home.contact;

  return (
    <Section lang={lang} heading={c.heading}>
      <div className="col-text">
        <p>{c.lead}</p>
        <div className="mt-8">
          <ContactForm strings={c} privacyHref={getPath("privacy", lang)} />
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-small">
          {c.directLinks.map((link) => (
            <li key={link.href}>
              <SmartLink link={link} />
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
