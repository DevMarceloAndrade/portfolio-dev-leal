import type { CSSProperties } from "react";
import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import benchmark from "@/content/map/benchmark.json";
import type { Locale } from "@/lib/i18n";
import { Counter, Reveal, RevealItem, SpotlightCard } from "@/components/fx";
import { Terminal } from "@/components/terminal/terminal";
import { SectionHead } from "./section-head";

export function QuerySection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const q = c.home.query;
  const ui = homeUi[lang].query;
  const anchor = c.sectionAnchors.consulta;
  const titleId = `${anchor}-titulo`;
  const numberLocale = c.htmlLang;
  const nf = new Intl.NumberFormat(numberLocale);

  // Os totais exibidos têm de ser os medidos: o build falha se divergirem.
  const t = q.comparison.totals;
  if (
    t.withoutMapTokens !== benchmark.totals.without_map_tokens ||
    t.withMapTokens !== benchmark.totals.with_map_tokens ||
    t.scenarios !== benchmark.scenario_count
  ) {
    throw new Error("Totais da consulta divergem de src/content/map/benchmark.json");
  }
  const ratio = Math.round(t.withoutMapTokens / t.withMapTokens);
  const withPct = Math.max((t.withMapTokens / t.withoutMapTokens) * 100, 0.8);
  const maxWeight = Math.max(...q.algorithm.weights.map((w) => w.weight));

  return (
    <section id={anchor} aria-labelledby={titleId} className="cv-auto relative overflow-x-clip border-t border-border py-16 md:py-24" style={{ "--cv-h": "1660px", "--cv-h-t": "2035px", "--cv-h-m": "2380px" } as CSSProperties}>
      {/* teto em perspectiva já no topo da seção + glow ciano atrás do terminal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[42rem] overflow-hidden [mask-image:linear-gradient(to_bottom,#000_40%,transparent)]"
      >
        <div className="grid-floor absolute inset-x-[-25%] top-0 h-full -scale-y-100 opacity-80" />
      </div>
      {/* Glows sem filter: blur: o degradê radial já esmaece sozinho (paradas suaves no lugar
          do blur de 64 px). O filtro em áreas de ~740 px era refeito pela GPU a cada quadro da
          rolagem e segurava a entrada da seção em ~24 fps. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[-10rem] top-[18rem] size-[46rem] opacity-[0.22]"
        style={{ background: "radial-gradient(circle closest-side, var(--cyan), rgb(44 229 255 / 0.55) 38%, rgb(44 229 255 / 0.18) 62%, transparent)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-12rem] top-[30rem] size-[36rem] opacity-[0.16]"
        style={{ background: "radial-gradient(circle closest-side, var(--violet), rgb(124 92 255 / 0.55) 40%, rgb(124 92 255 / 0.18) 64%, transparent)" }}
      />

      <div className="container-page relative">
        <SectionHead
          heading={q.heading}
          titleId={titleId}
          variant="blur"
          accent="cyan"
          highlight={lang === "en" ? "map" : "mapa"}
        />

        <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* O terminal acompanha a rolagem enquanto a coluna da direita passa. */}
          <Reveal variant="scale" className="min-w-0 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:col-span-7">
            <p className="label-mono mb-3 flex items-center gap-2">
              <span className="inline-block size-2 animate-pulse-glow rounded-full bg-lime shadow-[0_0_8px_rgb(198_255_61/0.6)]" aria-hidden="true" />
              {ui.terminalHint}
            </p>
            {/* Sem <PanBorder/> aqui: a moldura do terminal já tem o próprio anel animado logo
                por dentro, e a segunda faixa (3× a largura do painel, 1,1 mil px de altura) era
                mais uma camada enorme para rasterizar na entrada da seção. */}
            <div className="relative rounded-panel gradient-border shadow-[0_40px_100px_-40px_rgb(124_92_255/0.7)]">
              <Terminal lang={lang} variant="inline" />
            </div>
            <p className="mt-4 text-small text-text-3">{q.subsetNote}</p>
          </Reveal>

          <Reveal variant="right" stagger={0.1} className="min-w-0 space-y-6 lg:col-span-5">
            <RevealItem>
              <SpotlightCard
                color="rgb(198 255 61)"
                className="rounded-panel border border-border bg-surface/70 p-6"
              >
                <h3 className="label-mono text-text-2">{q.comparison.title}</h3>
                <p className="mt-4 flex items-baseline gap-3">
                  <Counter
                    to={ratio}
                    prefix="≈"
                    suffix="×"
                    locale={numberLocale}
                    className="font-mono text-display font-bold tracking-[-0.04em] text-text"
                  />
                  <span className="text-small text-text-2">{ui.ratioLabel}</span>
                </p>

                <dl className="mt-6 space-y-4 font-mono text-small">
                  {/* dt/dd filhos diretos do <div> (exigência do <dl>); a barra fica dentro do dd. */}
                  <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-3">
                    <dt className="text-text-3">{q.comparison.withoutLabel}</dt>
                    <dd className="contents">
                      <span className="text-magenta">
                        <Counter to={t.withoutMapTokens} locale={numberLocale} display={nf.format(t.withoutMapTokens)} />{" "}
                        <span className="text-text-3">{q.comparison.tokensUnit}</span>
                      </span>
                      <span className="col-span-2 mt-2 block h-2 rounded-full bg-magenta/80 shadow-glow-magenta" aria-hidden="true" />
                    </dd>
                  </div>
                  <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-3">
                    <dt className="text-text-3">{q.comparison.withLabel}</dt>
                    <dd className="contents">
                      <span className="text-lime">
                        <Counter to={t.withMapTokens} locale={numberLocale} display={nf.format(t.withMapTokens)} />{" "}
                        <span className="text-text-3">{q.comparison.tokensUnit}</span>
                      </span>
                      <span className="col-span-2 mt-2 block h-2 rounded-full bg-border" aria-hidden="true">
                        <span className="block h-full rounded-full bg-lime shadow-glow-lime" style={{ width: `${withPct}%` }} />
                      </span>
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 font-mono text-[0.75rem] text-text-3">
                  {q.comparison.totalsLabel}:{" "}
                  {ui.totalsTemplate.replace("{scenarios}", String(t.scenarios)).replace("{repos}", String(t.repos))}
                </p>
                <p className="mt-4 text-small text-text-2">{q.comparison.source}</p>
                <ul className="mt-3 space-y-1.5 text-small text-text-3">
                  {q.comparison.caveats.map((cv) => (
                    <li key={cv} className="flex gap-2">
                      <span aria-hidden="true" className="text-cyan">
                        ›
                      </span>
                      <span>{cv}</span>
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            </RevealItem>

          </Reveal>
        </div>

        {/* Como pontua: faixa de largura total abaixo das duas colunas. */}
        <Reveal variant="up" className="mt-10">
          <div className="grid gap-8 rounded-panel border border-border bg-bg-2/70 p-6 md:p-8 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-6">
              <h3 className="label-mono text-text-2">{q.algorithm.title}</h3>
              <ol className="mt-4 space-y-2 text-small text-text-2">
                {q.algorithm.steps.map((s, i) => (
                  <li key={s} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-2">
                    <span className="font-mono text-cyan tabular">{i + 1}.</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="min-w-0 lg:col-span-6">
              <p className="label-mono">{q.algorithm.weightsLabel}</p>
              <ul className="mt-4 space-y-2 font-mono text-[0.8rem]">
                {q.algorithm.weights.map((w) => (
                  <li key={w.field} className="grid grid-cols-[4.5rem_minmax(0,1fr)_1.5rem] items-center gap-3">
                    <span className="text-text-2">{w.field}</span>
                    <span className="h-1.5 rounded-full bg-border" aria-hidden="true">
                      <span className="block h-full rounded-full gradient-bg" style={{ width: `${(w.weight / maxWeight) * 100}%` }} />
                    </span>
                    <span className="text-right text-lime tabular">{w.weight}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 font-mono text-[0.75rem] text-text-3">{q.algorithm.tokenRule}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
