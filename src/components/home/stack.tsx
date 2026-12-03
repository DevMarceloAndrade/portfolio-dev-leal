import type { CSSProperties } from "react";
import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import type { Locale } from "@/lib/i18n";
import { Reveal, RevealItem, SpotlightCard } from "@/components/fx";
import { SectionHead } from "./section-head";
import { MarqueePause } from "./marquee-pause";
import styles from "./stack.module.css";

/** Tecnologias entre crases nos textos, sem repetição. */
function terms(bodies: string[]) {
  const out: string[] = [];
  for (const b of bodies) {
    b.split("`").forEach((part, i) => {
      if (i % 2 === 1 && !out.includes(part)) out.push(part);
    });
  }
  return out;
}

/** Texto corrido sem pílulas: as tecnologias só ganham cor (as etiquetas vêm embaixo). */
function StackText({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="text-text">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

// Grade rígida no desktop: duas colunas iguais nas três linhas (as larguras alternadas
// 5/7 e 7/5 liam como acaso, com o card de Infra alto e estreito). A altura casa por linha.
const SPANS = ["lg:col-span-6"];
/** Convenção de arquivo, não tecnologia: fica só como etiqueta do card, fora da faixa gigante. */
const NOT_IN_BAND = /^[a-z][\w-]*\.(ts|tsx|mjs)$/;
// Um acento só (ciano, no hover) para todos os grupos: a seção vem logo depois
// da Trajetória dessaturada e não pode virar arco-íris (mesma regra do SectionHead).
const SPOT = "rgb(44 229 255)";

function Marquee({ items, reverse, label }: { items: string[]; reverse?: boolean; label?: string }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden || undefined} aria-label={hidden ? undefined : label}>
      {/* Um nó por termo (o ✦ vem do CSS): a faixa repete tudo duas vezes. */}
      {items.map((t) => (
        <li key={t} className={styles.word}>
          {t}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <div
        className={`${styles.track} flex w-max animate-marquee`}
        style={reverse ? { animationDirection: "reverse" } : undefined}
      >
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

export function StackSection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const s = c.home.stack;
  const ui = homeUi[lang];
  const anchor = c.sectionAnchors.stack;
  const titleId = `${anchor}-titulo`;
  const all = terms(s.groups.map((g) => g.body)).filter((t) => !NOT_IN_BAND.test(t));
  const half = Math.ceil(all.length / 2);

  return (
    <section id={anchor} aria-labelledby={titleId} className="cv-auto relative overflow-hidden bg-bg-2 py-16 md:py-24" style={{ "--cv-h": "1650px", "--cv-h-t": "2375px", "--cv-h-m": "1975px" } as CSSProperties}>
      {/* Emenda com a seção anterior (fundo mais escuro): degradê, sem corte reto. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-bg to-transparent" />
      <div className="container-page relative">
        {/* A seção abre com o marquee: o título fica para leitores de tela, e o eyebrow encosta
            na faixa (mt menor) e funciona como legenda dela. */}
        <SectionHead heading={s.heading} titleId={titleId} accent="cyan" hideTitle numeral={false} />
      </div>

      <div id={`${anchor}-faixa`} className={`${styles.band} mt-8 md:mt-10 -rotate-2 space-y-3 border-y border-border bg-bg/70 py-6`}>
        <Marquee items={all.slice(0, half)} label={ui.stack.marqueeLabel} />
        <Marquee items={all.slice(half)} reverse />
      </div>
      <div className="container-page relative mt-5 flex justify-end">
        <MarqueePause pause={ui.stack.pause} resume={ui.stack.resume} controls={`${anchor}-faixa`} />
      </div>

      <div className="container-page mt-8">
        <Reveal as="ul" variant="up" stagger={0.06} amount={0.1} className="grid gap-4 lg:grid-cols-12">
          {s.groups.map((g, i) => {
            const chips = terms([g.body]);
            return (
              <RevealItem as="li" key={g.id} variant={i % 2 ? "scale" : "up"} className={`min-w-0 ${SPANS[i % SPANS.length]}`}>
                <SpotlightCard
                  color={SPOT}
                  className={`${styles.card} group h-full rounded-panel border border-border bg-surface/60 p-6 md:p-8`}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-h3 font-bold text-text">{g.title}</h3>
                    <span aria-hidden="true" className={`${styles.num} font-mono text-label text-text-3 tabular`}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {chips.map((t) => (
                      <li key={t} className={styles.chip}>
                        {t}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 hidden text-text-2 md:block">
                    <StackText text={g.body} />
                  </p>
                  <details className={`${styles.details} mt-4 md:hidden`}>
                    <summary className="inline-flex min-h-9 cursor-pointer items-center gap-2 font-mono text-small text-text-2">
                      <span aria-hidden="true" className={styles.chev}>
                        ›
                      </span>
                      {ui.stack.context}
                    </summary>
                    <p className="mt-2 text-text-2">
                      <StackText text={g.body} />
                    </p>
                  </details>
                </SpotlightCard>
              </RevealItem>
            );
          })}
        </Reveal>
        <p className="mt-6 text-small text-text-3">{s.note}</p>
      </div>
    </section>
  );
}
