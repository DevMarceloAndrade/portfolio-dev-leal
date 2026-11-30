import type { SiteContent } from "@/content";
import { graphKinds, heroStrings, type GraphKind } from "@/content/hero";
import records from "@/content/map/index.json";
import { sectionHref, type Locale } from "@/lib/i18n";
import { HeroGraph, type HeroGraphStrings } from "./hero-graph";
import { HeroTerminalButton } from "./hero-terminal-button";
import { ScrambleName } from "./scramble-name";
import styles from "./hero.module.css";

export type HeroProps = {
  lang: Locale;
  /** Dicionário do idioma: content[lang] de "@/content". */
  dict: SiteContent;
};

// Contagem por tipo calculada no servidor (o índice não vai para o bundle por aqui).
const kindCounts = graphKinds.reduce(
  (acc, k) => {
    acc[k] = (records as { kind: string }[]).filter((r) => r.kind === k).length;
    return acc;
  },
  {} as Record<GraphKind, number>,
);

/**
 * Hero em tela cheia: o texto (LCP) sai no HTML do servidor; o grafo 3D vivo
 * entra por trás, num client component que carrega three.js quando a página
 * fica ociosa.
 */
export function Hero({ lang, dict }: HeroProps) {
  const h = dict.home.hero;
  const s = heroStrings[lang];
  const workHref = sectionHref(lang, dict.sectionAnchors.trabalho);
  const contactHref = sectionHref(lang, dict.sectionAnchors.contato);

  const graphStrings: HeroGraphStrings = {
    caption: s.graphCaption,
    hint: s.graphHint,
    hintTouch: s.graphHintTouch,
    legendLabel: s.legendLabel,
    legendAction: s.legendAction,
    kinds: s.kinds,
    kindCounts,
    nodeQuery: s.nodeQuery,
    tooltipClick: s.tooltipClick,
    litStatus: s.litStatus,
    litClear: s.litClear,
    legendMore: s.legendMore,
  };

  return (
    <section aria-labelledby="hero-titulo" data-lang={lang} className={styles.hero}>
      <div className={styles.veil} aria-hidden="true" />
      <div className={styles.floor} aria-hidden="true">
        <div className="grid-floor absolute inset-0" />
      </div>

      <div className={`container-page ${styles.content}`}>
        <p className={styles.eyebrow}>
          <span className={styles.pulseDot} aria-hidden="true" />
          {s.eyebrow}
        </p>

        <h1 id="hero-titulo" className={`${styles.name} font-display text-mega font-bold gradient-text animate-gradient-pan`}>
          <span className="sr-only">{h.name}</span>
          <span aria-hidden="true" className={styles.interactive}>
            <ScrambleName text={h.name} />
          </span>
        </h1>

        <p className={styles.tagline}>
          <span className="text-cyan" aria-hidden="true">
            {"// "}
          </span>
          {s.tagline}
        </p>

        <p className={styles.positioning}>{h.positioning}</p>

        <p className={styles.status}>
          <span className={styles.statusDot} aria-hidden="true" />
          <span className="text-text-3">status:</span> {h.current}
        </p>

        <div className={styles.ctas}>
          <a href={workHref} className={styles.ctaPrimary}>
            {s.ctaWork}
            <span aria-hidden="true" className={styles.arrow}>
              →
            </span>
          </a>
          <HeroTerminalButton label={s.ctaTerminal} className={styles.ctaGhost} />
          <a href={contactHref} className={`${styles.ctaLink} link-underline`}>
            {s.ctaContact}
          </a>
          {h.links.cv ? (
            <a href={h.links.cv.href} className={`${styles.ctaLink} link-underline`}>
              {h.links.cv.label}
            </a>
          ) : null}
          <span className={styles.ctaSocial}>
            <a
              href={h.links.linkedin.href}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.iconBtn}
              aria-label={h.links.linkedin.label}
              title={h.links.linkedin.label}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
                <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.6h.06c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.77 2.5 4.77 5.76v5.59h-4v-4.96c0-1.18-.02-2.7-1.7-2.7-1.7 0-1.96 1.28-1.96 2.61v5.05h-4v-11Z" />
              </svg>
            </a>
            <a
              href={h.links.github.href}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.iconBtn}
              aria-label={h.links.github.label}
              title={h.links.github.label}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
                <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.1-1.47-1.1-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.3 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
              </svg>
            </a>
          </span>
        </div>

        <ul className={styles.meta} aria-label="Stack">
          {h.meta.flat().slice(0, 6).map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </div>

      {/* Depois do texto no DOM: na tabulação, os CTAs vêm antes da legenda do grafo. */}
      <HeroGraph strings={graphStrings} />

      <a href={workHref} className={styles.scroll}>
        <span className={styles.scrollTrack} aria-hidden="true">
          <span className={styles.scrollDot} />
        </span>
        <span className={styles.scrollLabel}>{s.scroll}</span>
      </a>
    </section>
  );
}
