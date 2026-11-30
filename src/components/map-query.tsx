"use client";

import { Fragment, useId, useRef, useState, useTransition, type FormEvent } from "react";
import type { QuerySection, QuerySuggestion } from "@/content/types";
import { query, type MapRecord, type QueryLine, type QueryResult } from "@/lib/map/query";

type MapQueryProps = {
  strings: QuerySection;
  /** Resultado da consulta inicial, calculado no servidor (mesmo algoritmo). */
  initialResult: QueryResult;
  /** Valor de <html lang>, para formatar números. */
  numberLocale: string;
  /** id do título da seção, para nomear a região. */
  labelledBy: string;
};

// O índice saneado (≈180 KB) só é baixado quando alguém interage. Se a carga
// falhar (rede, chunk antigo depois de um deploy), a promessa é descartada
// para a próxima tentativa buscar de novo.
let indexPromise: Promise<MapRecord[]> | null = null;
function loadIndex(): Promise<MapRecord[]> {
  indexPromise ??= import("@/content/map/index.json")
    .then((m) => m.default as MapRecord[])
    .catch((err: unknown) => {
      indexPromise = null;
      throw err;
    });
  return indexPromise;
}

/**
 * O que a linha impressa traz além de tipo, chave e caminho (que já estão nas
 * colunas): os símbolos e o texto depois de "|". Fatos e seções não têm nada
 * além da chave.
 */
function detailOf(line: QueryLine): string {
  if (line.kind === "fact" || line.kind === "section") return "";
  let head = line.kind + (line.methods ? ` ${line.methods}` : "") + ` ${line.key}`;
  if (line.path && line.path !== line.key) head += ` -> ${line.path}`;
  const rest = line.line.startsWith(head) ? line.line.slice(head.length) : line.line;
  return rest.replace(/^\s*::\s*/, "").replace(/^\s*\|\s*/, "").trim();
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}

/**
 * Peça interativa da home. Rende dois itens na grade da seção: o comparativo
 * medido, na margem (fixo ao rolar no desktop), e o painel da consulta, na
 * coluna larga.
 */
export function MapQuery({ strings, initialResult, numberLocale, labelledBy }: MapQueryProps) {
  const { prompt, results, comparison, algorithm } = strings;
  const [input, setInput] = useState(strings.initialQuery);
  const [asked, setAsked] = useState(strings.initialQuery);
  const [result, setResult] = useState<QueryResult>(initialResult);
  const [announce, setAnnounce] = useState("");
  const [failed, setFailed] = useState(false);
  const [fullLines, setFullLines] = useState(false);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  const nf = new Intl.NumberFormat(numberLocale);
  const nf1 = new Intl.NumberFormat(numberLocale, { maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat(numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const plural = new Intl.PluralRules(numberLocale);

  const active: QuerySuggestion | undefined = strings.suggestions.find((s) => s.query === asked);

  function run(text: string) {
    const q = text.trim();
    if (!q) {
      inputRef.current?.focus();
      return;
    }
    if (pending) return;
    // Esvazia a região viva antes: repetir a mesma consulta volta a ser anunciado.
    setAnnounce("");
    startTransition(async () => {
      try {
        const index = await loadIndex();
        const r = query(index, q);
        startTransition(() => {
          setFailed(false);
          setResult(r);
          setAsked(q);
          setAnnounce(fill(results.liveTemplate, { count: r.lines.length, query: q, used: r.usedTokens, budget: r.budget }));
        });
      } catch {
        startTransition(() => {
          setFailed(true);
          setAnnounce(results.loadError);
        });
      }
    });
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    run(input);
  }

  function pick(s: QuerySuggestion) {
    setInput(s.query);
    run(s.query);
  }

  const used = result.usedTokens;
  const budget = result.budget;
  const hasReserved = result.lines.some((l) => l.reserved);
  const skippedText =
    result.skipped > 0
      ? fill(plural.select(result.skipped) === "one" ? results.skipped.one : results.skipped.other, {
          count: nf.format(result.skipped),
        })
      : "";

  return (
    <>
      {/* Comparativo medido: na margem, acompanha a lista ao rolar no desktop. */}
      <aside className="col-margin map-compare-side" aria-labelledby={`${uid}-cmp`}>
        <h3 id={`${uid}-cmp`} className="label-meta text-ink">
          {comparison.title}
        </h3>
        {active?.benchmark ? (
          <div className="mt-3">
            <p className="text-small">
              {fill(comparison.scenarioTemplate, { scenario: active.benchmark.scenario, repo: active.benchmark.repo })}
            </p>
            <dl className="map-compare mt-3">
              <div>
                <dt>{comparison.withoutLabel}</dt>
                <dd>
                  {nf.format(active.benchmark.withoutMapTokens)} <span className="unit">{comparison.tokensUnit}</span>
                </dd>
              </div>
              <div>
                <dt>{comparison.withLabel}</dt>
                <dd className="text-hit">
                  {nf.format(active.benchmark.withMapTokens)} <span className="unit">{comparison.tokensUnit}</span>
                </dd>
              </div>
              <div>
                <dt>{comparison.readsLabel}</dt>
                <dd>{nf.format(active.benchmark.withoutMapReads)}</dd>
              </div>
              <div>
                <dt>{comparison.precisionLabel}</dt>
                <dd>{nf2.format(active.benchmark.withoutMapPrecision)}</dd>
              </div>
            </dl>
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-small">{comparison.totalsLabel}</p>
            <dl className="map-compare mt-3">
              <div>
                <dt>{comparison.withoutLabel}</dt>
                <dd>
                  {nf.format(comparison.totals.withoutMapTokens)} <span className="unit">{comparison.tokensUnit}</span>
                </dd>
              </div>
              <div>
                <dt>{comparison.withLabel}</dt>
                <dd className="text-hit">
                  {nf.format(comparison.totals.withMapTokens)} <span className="unit">{comparison.tokensUnit}</span>
                </dd>
              </div>
            </dl>
          </div>
        )}
        <p className="mt-4 font-mono text-meta text-annotation">{comparison.source}</p>
        <ul className="mt-3 space-y-1 text-meta-lg text-annotation">
          {comparison.caveats.map((c) => (
            <li key={c} className="map-caveat">
              {c}
            </li>
          ))}
        </ul>
      </aside>

      <div className="map-query col-wide" data-section={labelledBy}>
        <div className="map-sheet">
          <div className="map-main">
            <form onSubmit={onSubmit} role="search">
              <label htmlFor={`${uid}-q`} className="label-meta">
                {prompt.inputLabel}
              </label>
              <div className="map-field mt-2">
                <div className="map-prompt">
                  <span aria-hidden="true" className="map-caret">
                    &gt;
                  </span>
                  <input
                    ref={inputRef}
                    id={`${uid}-q`}
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    value={input}
                    placeholder={prompt.placeholder}
                    onChange={(e) => setInput(e.target.value)}
                    onFocus={() => void loadIndex().catch(() => undefined)}
                    aria-describedby={prompt.languageNote ? `${uid}-note` : undefined}
                    className="map-input"
                  />
                </div>
                <div className="map-actions">
                  {/* aria-disabled em vez de disabled: o botão não perde o foco durante a consulta. */}
                  <button type="submit" className="map-button" aria-disabled={pending || undefined}>
                    {prompt.submit}
                  </button>
                  <button
                    type="button"
                    className="map-button map-button-quiet"
                    onClick={() => {
                      setInput("");
                      inputRef.current?.focus();
                    }}
                  >
                    {prompt.clear}
                  </button>
                </div>
              </div>
              {prompt.languageNote ? (
                <p id={`${uid}-note`} className="mt-2 text-small text-annotation">
                  {prompt.languageNote}
                </p>
              ) : null}
            </form>

            <div className="mt-5">
              <p id={`${uid}-sug`} className="label-meta">
                {prompt.suggestionsLabel}
              </p>
              <ul aria-labelledby={`${uid}-sug`} className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                {strings.suggestions.map((s) => (
                  <li key={s.query}>
                    <button
                      type="button"
                      className="map-suggestion"
                      aria-pressed={asked === s.query}
                      onClick={() => pick(s)}
                      onPointerEnter={() => void loadIndex().catch(() => undefined)}
                    >
                      {s.query}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Resultado */}
            <div className="mt-7" aria-busy={pending}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <h3 id={`${uid}-res`} className="label-meta text-ink">
                  {results.caption}
                  <span className="text-annotation"> · {fill(results.countTemplate, { count: result.lines.length })}</span>
                </h3>
                <p className="font-mono text-meta-lg tabular">
                  <span className="label-meta">{results.budgetLabel} </span>
                  <span className="text-ink">{fill(results.budgetTemplate, { used: nf.format(used), budget: nf.format(budget) })}</span>
                </p>
              </div>

              <p className="map-weights mt-1">
                <span className="label-meta">{algorithm.weightsLabel}</span>{" "}
                {algorithm.weights.map((w) => (
                  <Fragment key={w.field}>
                    <span className="whitespace-nowrap">
                      {w.field} <span className="text-ink">{w.weight}</span> ·
                    </span>{" "}
                  </Fragment>
                ))}
                <span className="whitespace-nowrap">{algorithm.tokenRule}</span>
              </p>

              <div className="map-meter mt-2" aria-hidden="true">
                {result.lines.map((line, i) => (
                  <span key={i} style={{ width: `${(line.tokens / budget) * 100}%` }} />
                ))}
              </div>

              <p className="sr-only" aria-live="polite" role="status">
                {announce}
              </p>

              {failed ? <p className="mt-4 text-small text-accent">{results.loadError}</p> : null}

              {result.lines.length === 0 ? (
                <p className="mt-4 text-small">{results.empty}</p>
              ) : (
                <>
                  <div className="map-row map-head mt-4" aria-hidden="true">
                    <span>{results.columns.rank}</span>
                    <span>{results.columns.kind}</span>
                    <span>
                      {results.columns.key} / {results.columns.path}
                    </span>
                    <span className="text-right">{results.columns.score}</span>
                    <span className="text-right">{results.columns.tokens}</span>
                  </div>
                  <ol aria-labelledby={`${uid}-res`} className="map-list" data-full={fullLines || undefined}>
                    {result.lines.map((line, i) => {
                      const detail = detailOf(line);
                      const fact = line.kind === "fact" || line.kind === "section";
                      // "…" no fim vem do próprio query_map, que corta o texto de cada linha.
                      const cut = (fullLines ? line.line : detail).endsWith("…");
                      return (
                      <li key={`${line.kind}-${line.key}-${line.path}`} className="map-item">
                        <div className="map-row">
                          <span className="map-rank tabular text-annotation">
                            <span className="sr-only">{results.columns.rank} </span>
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span className="map-kind">
                            <span className="sr-only">{results.columns.kind}: </span>
                            {line.kind}
                          </span>
                          <span className="map-keypath">
                            <span className="sr-only">{results.columns.key}: </span>
                            <span className={`map-key font-medium text-ink${fact ? " map-key-fact" : ""}`} title={line.key}>
                              {line.key}
                            </span>
                            {line.reserved ? <span className="map-reserved">{results.reservedTag}</span> : null}
                            {line.path ? (
                              <span className="map-path" title={line.path}>
                                <span className="sr-only">{results.columns.path}: </span>
                                {line.path}
                              </span>
                            ) : null}
                          </span>
                          <span className="map-score text-right tabular" data-unit={results.units.score}>
                            <span className="sr-only">{results.columns.score}: </span>
                            {nf1.format(line.score)}
                          </span>
                          <span className="map-tokens text-right tabular text-annotation" data-unit={results.units.tokens}>
                            <span className="sr-only">{results.columns.tokens}: </span>
                            {line.tokens}
                          </span>
                        </div>
                        {fullLines || detail ? (
                          <p className="map-line">
                            {fullLines ? line.line : detail}
                            {cut ? <span className="map-cut"> {results.cutTag}</span> : null}
                          </p>
                        ) : null}
                      </li>
                      );
                    })}
                  </ol>
                </>
              )}

              {result.skippedItems.length ? (
                <ul className="map-skipped">
                  {result.skippedItems.slice(0, 2).map((s) => (
                    <li key={`${s.kind}-${s.key}-${s.path}`}>
                      <span className="map-skipped-key">
                        {s.kind} {s.key}
                      </span>{" "}
                      <span className="whitespace-nowrap">— {fill(results.skippedItem, { tokens: s.tokens, left: s.left })}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                {skippedText ? <p className="font-mono text-meta-lg text-annotation">{skippedText}</p> : <span />}
                <button
                  type="button"
                  className="map-toggle"
                  aria-pressed={fullLines}
                  onClick={() => setFullLines((v) => !v)}
                >
                  {results.expandLines}
                </button>
              </div>
              {hasReserved ? <p className="mt-2 max-w-measure text-small text-annotation">{results.reservedNote}</p> : null}
            </div>
          </div>

          {/* Os pesos já estão sobre o ranking; aqui só o passo a passo, com os bônus. */}
          <div className="map-foot">
            <details className="map-details">
              <summary className="label-meta cursor-pointer text-ink">{algorithm.title}</summary>
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-small">
                {algorithm.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </details>
          </div>
        </div>
        {/* Legenda fixa do recorte, fora do painel. */}
        <p className="mt-3 max-w-measure text-small text-annotation">{strings.subsetNote}</p>
      </div>
    </>
  );
}
