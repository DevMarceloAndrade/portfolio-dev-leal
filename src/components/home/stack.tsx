import type { CSSProperties } from "react";
import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import type { Locale } from "@/lib/i18n";
import { Reveal, RevealItem, SpotlightCard } from "@/components/fx";
import { SectionHead } from "./section-head";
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
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

// Grade assimétrica (12 colunas no desktop).
const SPANS = ["lg:col-span-7", "lg:col-span-5", "lg:col-span-5", "lg:col-span-7", "lg:col-span-7", "lg:col-span-5"];
const COLORS = ["rgb(124 92 255)", "rgb(44 229 255)", "rgb(198 255 61)", "rgb(255 61 154)", "rgb(124 92 255)", "rgb(44 229 255)"];
const CSS = ["var(--violet)", "var(--cyan)", "var(--lime)", "var(--magenta)", "var(--violet)", "var(--cyan)"];
const TEXT = ["text-violet-text", "text-cyan", "text-lime", "text-magenta", "text-violet-text", "text-cyan"];

function Marquee({ items, reverse, label }: { items: string[]; reverse?: boolean; label?: string }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden || undefined} aria-label={hidden ? undefined : label}>
      {items.map((t, i) => (
        <li key={t} className="flex items-center gap-10 whitespace-nowrap">
          <span className={styles.word} style={{ "--c": CSS[i % CSS.length] } as CSSProperties}>
            {t}
          </span>
          <span aria-hidden="true" className="text-violet">
            ✦
          </span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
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
  const all = terms(s.groups.map((g) => g.body));
  const half = Math.ceil(all.length / 2);

  return (
    <section id={anchor} aria-labelledby={titleId} className="cv-auto relative overflow-hidden bg-bg-2 py-16 md:py-24" style={{ "--cv-h": "900px" } as CSSProperties}>
      {/* Emenda com a seção anterior (fundo mais escuro): degradê, sem corte reto. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-bg to-transparent" />
      <div className="container-page relative">
        {/* A seção abre com o marquee: o título fica para leitores de tela. */}
        <SectionHead heading={s.heading} titleId={titleId} accent="cyan" hideTitle numeral={false} />
      </div>

      <div className="mt-8 -rotate-2 space-y-3 border-y border-border bg-bg/70 py-6">
        <Marquee items={all.slice(0, half)} label={ui.stack.marqueeLabel} />
        <Marquee items={all.slice(half)} reverse />
      </div>

      <div className="container-page mt-14">
        <Reveal as="ul" variant="up" stagger={0.06} amount={0.1} className="grid gap-4 lg:grid-cols-12">
          {s.groups.map((g, i) => {
            const chips = terms([g.body]);
            return (
              <RevealItem as="li" key={g.id} variant={i % 2 ? "scale" : "up"} className={`min-w-0 ${SPANS[i % SPANS.length]}`}>
                <SpotlightCard
                  color={COLORS[i % COLORS.length]}
                  className="group h-full rounded-panel border border-border bg-surface/60 p-6 backdrop-blur-sm transition-colors hover:border-border-strong md:p-8"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className={`text-h3 font-bold ${TEXT[i % TEXT.length]}`}>{g.title}</h3>
                    <span aria-hidden="true" className="font-mono text-label text-text-3 tabular">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <ul className="mt-4 flex flex-wrap gap-2" aria-label="Stack">
                    {chips.map((t) => (
                      <li key={t} className={styles.chip} style={{ "--c": CSS[i % CSS.length] } as CSSProperties}>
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
