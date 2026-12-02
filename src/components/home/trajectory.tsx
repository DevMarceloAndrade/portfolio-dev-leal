import type { CSSProperties } from "react";
import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import type { Locale } from "@/lib/i18n";
import { SmartLink } from "@/components/smart-link";
import { SectionHead } from "./section-head";
import { TimelineTrack } from "./timeline-line";
import { TrajectorySpy } from "./trajectory-spy";
import styles from "./trajectory.module.css";
import { Glyph } from "@/components/icons";

/**
 * Trajetória agrupada por ano: o ano em contorno neutro fica preso à esquerda
 * enquanto os itens daquele ano passam à direita (sem repetir "2026" quatro
 * vezes). A linha se desenha com a rolagem; cada marco acende quando ela
 * passa. Cor só no item em andamento (período aberto, "2026–").
 */
/**
 * Régua de duração (meses desde jan/2023). Só a granularidade que os
 * períodos do texto sustentam: ano inteiro quando o texto diz só o ano;
 * mês quando diz o mês. `null` no fim: em andamento.
 */
const RULER_START = 2023;
const RULER_YEARS = 4;
/**
 * Escala com quebra: 2023–2025 (36 meses) em 40% da largura e 2026 (o ano
 * com o ecossistema de IA, Foco e Mapa) em 60%; em escala única essas três
 * viravam tracinhos espremidos na borda.
 */
const PAST_MONTHS = 36;
const PAST_W = 40;
const xAt = (m: number) => (m <= PAST_MONTHS ? (m / PAST_MONTHS) * PAST_W : PAST_W + ((m - PAST_MONTHS) / 12) * (100 - PAST_W));
const AXIS: { label: string; at: number }[] = [
  ...Array.from({ length: RULER_YEARS }, (_, k) => ({ label: String(RULER_START + k), at: xAt(k * 12) })),
  { label: "jul", at: xAt(PAST_MONTHS + 6) },
];
const RANGES: Record<string, [number, number | null]> = {
  estudo: [0, 36],
  sga: [36, null],
  foco: [44, 47],
  mapa: [46, 47],
};
/** Linha extra da régua, logo abaixo da SGA: o ecossistema de IA (jul/2026–), o destaque. */
const ECO_RANGE: [number, null] = [42, null];

/**
 * Período sem o ano do grupo (o ano grande já o diz): "set–nov 2026" vira
 * "set–nov"; "2026" e "2026–" somem. Intervalos entre anos ficam inteiros.
 */
function shortPeriod(period: string, year: number): string {
  const p = period.trim();
  const y = String(year);
  if (p === y || p === `${y}–`) return "";
  if (p.endsWith(` ${y}`)) return p.slice(0, -(y.length + 1));
  return p;
}

export function TrajectorySection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const t = c.home.trajectory;
  const ui = homeUi[lang].trajectory;
  const anchor = c.sectionAnchors.trajetoria;
  const titleId = `${anchor}-titulo`;

  const groups: { year: number; items: typeof t.items }[] = [];
  for (const item of t.items) {
    const last = groups.at(-1);
    if (last && last.year === item.startYear) last.items.push(item);
    else groups.push({ year: item.startYear, items: [item] });
  }

  return (
    <section id={anchor} aria-labelledby={titleId} className="cv-auto relative overflow-x-clip py-16 md:py-24" style={{ "--cv-h": "2600px" } as CSSProperties}>
      <div className="container-page">
        <SectionHead heading={t.heading} titleId={titleId} variant="scale" numeral={false} />
        <TrajectorySpy sectionId={anchor} />

        {/* Régua de duração, uma só para a seção: todas as etapas na mesma escala; a em leitura acende. */}
        <figure className={styles.ruler}>
          <figcaption className={styles.rulerCap}>{ui.ruler}</figcaption>
          <ol className={styles.rulerRows}>
            {t.items.flatMap((item) => {
              const r = RANGES[item.id];
              if (!r) return [];
              const end = r[1] ?? RULER_YEARS * 12;
              const row = (
                <li key={item.id} className={styles.rulerRow} data-open={r[1] === null || undefined} data-step={`etapa-${item.id}`}>
                  <span className={styles.rulerLabel}>
                    <span className="sr-only">{item.period}: </span>
                    {item.role}
                  </span>
                  <span className={styles.rulerTrack} aria-hidden="true">
                    <span
                      className={styles.rulerBar}
                      style={{ left: `${xAt(r[0])}%`, width: `${Math.max(1.2, xAt(end) - xAt(r[0]))}%` }}
                    />
                  </span>
                </li>
              );
              if (item.id !== "sga") return [row];
              // O ecossistema de IA (memória + mapas) acende junto com a SGA.
              return [
                row,
                <li key="eco" className={`${styles.rulerRow} ${styles.rulerEco}`} data-open="" data-step="etapa-sga">
                  <span className={styles.rulerLabel}>
                    <span className="sr-only">{ui.ecoPeriod}: </span>
                    {ui.eco}
                  </span>
                  <span className={styles.rulerTrack} aria-hidden="true">
                    <span
                      className={styles.rulerBar}
                      style={{ left: `${xAt(ECO_RANGE[0])}%`, width: `${xAt(RULER_YEARS * 12) - xAt(ECO_RANGE[0])}%` }}
                    />
                  </span>
                </li>,
              ];
            })}
          </ol>
          <p className={styles.rulerAxis} aria-hidden="true">
            {AXIS.map((a) => (
              <span key={a.label} style={{ left: `${a.at}%` }} data-break={a.at === PAST_W || undefined}>
                {a.label}
              </span>
            ))}
          </p>
        </figure>

        <TimelineTrack className="mt-12 md:mt-14" lineClassName={styles.line}>
          <ol className={styles.groups}>
            {groups.map((g) => (
              <li
                key={g.year}
                className={styles.group}
                data-now={g.items.some((it) => it.period.trim().endsWith("–")) || undefined}
              >
                <div className={styles.yearCol}>
                  <p className={styles.year}>
                    <time dateTime={String(g.year)}>{g.year}</time>
                  </p>
                  <p className={styles.yearCount}>
                    {g.items.some((it) => it.period.trim().endsWith("–")) && g.items.length > 1
                      ? ui.nestedCount.replace("{n}", String(g.items.length - 1))
                      : `${g.items.length} ${ui.milestone[g.items.length === 1 ? 0 : 1]}`}
                  </p>
                  {/* Índice do ano: cada etapa com o período; a que está em leitura fica marcada.
                      Num ano com um cargo em andamento, as outras etapas são marcos dentro dele. */}
                  {(() => {
                    const nowItem = g.items.find((it) => it.period.trim().endsWith("–"));
                    const nested = !!nowItem && g.items.length > 1;
                    const link = (item: (typeof g.items)[number], mark?: number) => {
                      const now = item.period.trim().endsWith("–");
                      if (mark !== undefined) {
                        // Marco dentro do ano corrente: o título já está ao lado, aqui só
                        // número e período (o nome fica para leitor de tela e no title).
                        return (
                          <a href={`#etapa-${item.id}`} className={styles.yearLink} data-mark="" title={item.role}>
                            <span className={styles.yearLinkPeriod}>
                              <span className={styles.yearLinkNum}>{String(mark).padStart(2, "0")}</span>
                              <span className={styles.yearLinkName}>{ui.short[item.id] ?? item.role}</span>
                              <span className={styles.yearLinkWhen}>
                                {shortPeriod(item.period, g.year) || item.period.replace(/–$/, "")}
                              </span>
                              <span aria-hidden="true" className={styles.yearLinkArrow}>
                                ↓
                              </span>
                            </span>
                            <span className="sr-only">{item.role}</span>
                          </a>
                        );
                      }
                      return (
                        <a href={`#etapa-${item.id}`} className={styles.yearLink}>
                          {shortPeriod(item.period, g.year) || now ? (
                            <span className={styles.yearLinkPeriod}>
                              {shortPeriod(item.period, g.year)}
                              {now ? <span className={styles.yearLinkNow}>{ui.now}</span> : null}
                            </span>
                          ) : null}
                          <span className={styles.yearLinkRole}>
                            {item.role}
                            {item.org ? <span className={styles.yearLinkOrg}> · {item.org}</span> : null}
                          </span>
                        </a>
                      );
                    };
                    return nested && nowItem ? (
                      <ol className={styles.yearIndex}>
                        <li>{link(nowItem)}</li>
                        {/* Fora do bloco do cargo, com fio próprio: são projetos próprios, não da empresa. */}
                        <li className={styles.yearOwn}>
                          <p className={styles.yearMarks}>{ui.marks}</p>
                          <ol className={styles.yearSub}>
                            {g.items
                              .filter((it) => it !== nowItem)
                              .map((item, k) => (
                                <li key={item.id}>{link(item, k + 1)}</li>
                              ))}
                          </ol>
                        </li>
                      </ol>
                    ) : (
                      <ol className={styles.yearIndex}>
                        {g.items.map((item) => (
                          <li key={item.id}>{link(item)}</li>
                        ))}
                      </ol>
                    );
                  })()}
                </div>
                <ol className={styles.items}>
                  {g.items.map((item) => {
                    const now = item.period.trim().endsWith("–");
                    return (
                      <li key={item.id} id={`etapa-${item.id}`} className={styles.item} data-now={now || undefined}>
                        <span aria-hidden="true" className={styles.dot} />
                        {/* Sem Reveal: o texto já sai visível do servidor (o marco acende com a rolagem
                            pelo CSS do ponto); antes, etapas fora da tela ficavam em branco. */}
                        <div className="min-w-0">
                          {shortPeriod(item.period, g.year) || now || ui.when[item.id] ? (
                            <p className={styles.period}>
                              <span className="tabular">
                                <span className="sr-only">{item.period} · </span>
                                <span aria-hidden="true">{shortPeriod(item.period, g.year) || ui.when[item.id]}</span>
                              </span>
                              {now ? <span className={styles.now}>{ui.now}</span> : null}
                            </p>
                          ) : (
                            <p className="sr-only">{item.period}</p>
                          )}
                          <h3 className="mt-2 text-h2 font-bold">
                            {item.role}
                            {item.org ? (
                              <>
                                ,{" "}
                                <span className="font-medium text-text-3">{item.org}</span>
                              </>
                            ) : null}
                          </h3>
                          {item.orgNote ? <p className="mt-1.5 font-mono text-[0.8125rem] text-text-3">{item.orgNote}</p> : null}
                          <p className="mt-3 max-w-measure text-body-lg text-text-2">{item.summary}</p>
                          {item.points.length ? (
                            <ul className="mt-4 max-w-measure space-y-2 text-text-2">
                              {item.points.map((p) => (
                                <li key={p} className="flex gap-3">
                                  <span aria-hidden="true" className="mt-[0.8em] h-px w-3 shrink-0 bg-border-strong" />
                                  <span>{p}</span>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                          {item.projects ? (
                            <div className="mt-7 max-w-[48rem]">
                              <p className="label-mono text-text-2">{item.projects.title}</p>
                              {/* Dois níveis: o par em destaque (ecossistema + mapas) numa caixa lima,
                                  e as frentes dos times numa grade compacta. */}
                              <div className="mt-3 rounded-card bg-lime/[0.05] p-4 ring-1 ring-lime/25 ring-inset sm:p-5">
                                <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-lime uppercase">◆ {ui.featured}</p>
                                <ul className="mt-3 grid gap-5 md:grid-cols-2 md:gap-6">
                                  {item.projects.items
                                    .filter((p) => p.highlight)
                                    .map((p, k) => (
                                      <li key={p.label} className={`flex min-w-0 flex-col ${k > 0 ? "md:border-l md:border-lime/20 md:pl-6" : ""}`}>
                                        <p className="font-mono text-[0.75rem] font-medium tracking-[0.08em] text-lime uppercase">
                                          {p.label}
                                          {p.when ? <span className="ml-2 tracking-normal text-text-3 normal-case">{p.when}</span> : null}
                                        </p>
                                        <p className="mt-1.5 text-text">{p.what}</p>
                                        {k === 0 && ui.ecoStats.length ? (
                                          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                                            {ui.ecoStats.map((st) => (
                                              <div key={st.label} className="flex items-baseline gap-1.5">
                                                <dt className="sr-only">{st.label}</dt>
                                                <dd className="font-display text-[1.625rem] leading-none font-bold text-text tabular">{st.value}</dd>
                                                <dd aria-hidden="true" className="font-mono text-[0.75rem] text-text-2">{st.label}</dd>
                                              </div>
                                            ))}
                                          </dl>
                                        ) : null}
                                        <ProjectTags p={p} linkApart />
                                        {/* Mesma anatomia nas duas colunas: rótulo, frase, chips e o estudo logo
                                            depois dos chips (sem vão quando uma coluna é mais curta). */}
                                        {p.link ? (
                                          <p className="pt-4">
                                            <SmartLink link={p.link} className="btn-link text-small">
                                              {p.link.label}
                                              <Glyph dir="right" />
                                            </SmartLink>
                                          </p>
                                        ) : null}
                                      </li>
                                    ))}
                                </ul>
                              </div>
                              <p className="mt-6 font-mono text-[0.6875rem] tracking-[0.1em] text-text-3 uppercase">{ui.teams}</p>
                              <ul className="mt-3 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                                {/* 5 frentes + uma célula de resumo: a grade de 2 colunas fecha reta sem
                                    esticar a última frente. */}
                                {item.projects.items
                                  .filter((p) => !p.highlight)
                                  .map((p) => (
                                    <li key={p.label} className="min-w-0 border-t border-border pt-3">
                                      <p className="font-mono text-[0.75rem] font-medium tracking-[0.08em] text-cyan uppercase">{p.label}</p>
                                      <p className="mt-1.5 text-text">
                                        {p.what}
                                        {p.when ? <span className="ml-2 font-mono text-[0.75rem] whitespace-nowrap text-text-3">{p.when}</span> : null}
                                      </p>
                                      <ProjectTags p={p} />
                                    </li>
                                  ))}
                                {ui.teamsSummary ? (
                                  <li className="min-w-0 border-t border-lime/40 pt-3">
                                    <p className="font-mono text-[0.75rem] font-medium tracking-[0.08em] text-lime uppercase">{ui.teamsSummary.label}</p>
                                    <p className="mt-1.5 text-text">{ui.teamsSummary.text}</p>
                                    <ProjectTags p={{ label: ui.teamsSummary.label, what: ui.teamsSummary.text, tags: ui.teamsSummary.tags }} />
                                  </li>
                                ) : null}
                              </ul>
                            </div>
                          ) : null}
                          {item.link ? (
                            <p className="mt-4">
                              <SmartLink link={item.link} className="btn-link text-small">
                                {item.link.label}
                                <Glyph dir="right" />
                              </SmartLink>
                            </p>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </li>
            ))}
          </ol>
        </TimelineTrack>
      </div>
    </section>
  );
}

type ProjectItem = NonNullable<(typeof content)["pt"]["home"]["trajectory"]["items"][number]["projects"]>["items"][number];

/**
 * Tags de uma frente e o link do estudo, quando houver. Chips sempre neutros: o
 * acento de cada frente fica no rótulo mono (ciano nos times, lima no destaque).
 */
function ProjectTags({ p, linkApart = false }: { p: ProjectItem; linkApart?: boolean }) {
  return (
    <ul className="mt-2.5 flex flex-wrap items-center gap-1.5">
      {p.tags.map((t) => (
        <li
          key={t}
          className="rounded-full border border-border-strong px-2.5 py-0.5 font-mono text-[0.75rem] text-text-2"
        >
          {t}
        </li>
      ))}
      {p.link && !linkApart ? (
        <li className="ml-1">
          <SmartLink link={p.link} className="btn-link text-small">
            {p.link.label}
            <Glyph dir="right" />
          </SmartLink>
        </li>
      ) : null}
    </ul>
  );
}
