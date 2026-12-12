import { Fragment } from "react";
import type { SiteContent } from "@/content";
import { heroStrings } from "@/content/hero";
import { sectionHref, type Locale } from "@/lib/i18n";
import { HeroBlueprint, HeroPaper, HeroPlanTop, HeroTitleBlock } from "./hero-blueprint";
import { HeroStack, HeroStackTeaser } from "./hero-stack";
import { HeroTerminalButton } from "./hero-terminal-button";
import { ScrambleName } from "./scramble-name";
import styles from "./hero.module.css";
import { Glyph } from "@/components/icons";

/**
 * Quebras compostas de propósito nas linhas `stack:` e `agentes:` (5 + 5 e 4 + 3): a
 * linha não depende da largura da fonte, então a chegada da mono não muda a quebra (CLS 0)
 * e nenhum item fica órfão. No celular o rótulo entra no fluxo e os nomes quebram na largura
 * inteira (2 linhas por lista): todos à vista, sem trilho escondido.
 */
const STACK_BREAK = 5;
const AGENTS_BREAK = 4;

export type HeroProps = {
  lang: Locale;
  /** Dicionário do idioma: content[lang] de "@/content". */
  dict: SiteContent;
};

/**
 * Hero em tela cheia: o texto (LCP) sai no HTML do servidor; a Pilha Arquitetural
 * Isométrica entra à direita (desktop) ou abaixo dos CTAs (mobile/tablet). Ela sai no HTML
 * só com etiquetas e guias; o pôster AVIF entra após a hidratação e a cena WebGL
 * (three.js) é importada sob demanda na ociosidade depois do `load` (no celular, só
 * quando a pilha se aproxima da tela).
 */
export function Hero({ lang, dict }: HeroProps) {
  const h = dict.home.hero;
  const s = heroStrings[lang];
  const workHref = sectionHref(lang, dict.sectionAnchors.trabalho);
  const contactHref = sectionHref(lang, dict.sectionAnchors.contato);
  const methodHref = sectionHref(lang, dict.sectionAnchors.metodo);

  return (
    <section aria-labelledby="hero-titulo" data-lang={lang} className={styles.hero}>
      {/* celular e tablet: um recorte da planta técnica no alto, atrás do nome (sob o eco) */}
      <HeroPlanTop />
      {/* celular: eco estático da pilha atrás do título (a interativa vem abaixo dos CTAs) */}
      <HeroStackTeaser lang={lang} />
      <div className={styles.veil} aria-hidden="true" />
      {/* desktop: a folha da planta continua, bem baixa, na margem e no alto do texto */}
      <HeroPaper />
      {/* réguas de prancheta (só traços: a cada 8 px, maior a cada 40) nas bordas e no pé,
          emoldurando a planta técnica atrás da pilha */}
      <div className={styles.rulers} aria-hidden="true">
        <div className={styles.rulerY} data-side="L" />
        <div className={styles.rulerY} data-side="R" />
        <div className={styles.rulerX} />
      </div>

      <div className={`container-page ${styles.content}`}>
        <p className={styles.eyebrow}>
          {/* telas altas: o carimbo da folha na faixa acima do eyebrow (fora do fluxo: não desce o nome) */}
          <HeroTitleBlock lang={lang} />
          <span className={styles.statusSquare} aria-hidden="true" />
          {/* Onde trabalho, numa linha mono de prompt (sem selo de vidro nem "sistema online"). */}
          <span>
            <span className={styles.eyebrowPrompt} aria-hidden="true">
              {s.eyebrow}{" "}
            </span>
            {/* Sem o ano: em 2026, "desde 2026" lia como marco fraco no selo (r4). O whoami mantém. */}
            <span className={styles.eyebrowCurrent}>{h.current.replace(/,?\s+(?:desde|since)\s+\d{4}$/i, "")}</span>
          </span>
        </p>

        <h1 id="hero-titulo" className={`${styles.name} font-display text-mega font-bold`}>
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

        <p className={styles.positioning}>
          <span className={styles.posLong}>{h.positioning}</span>
          <span className={styles.posShort}>{h.positioningShort}</span>
        </p>

        {/* Os agentes com nome já na dobra (o detalhe de cada um fica no Método). Grade de
            duas colunas: o rótulo à esquerda; os nomes quebram alinhados ao primeiro nome, e o
            link "na prática" fica numa linha própria, como CTA, em vez de pendurado no fim. */}
        <div className={styles.agents}>
          <div className={styles.agentRow}>
          <span id="hero-stack" className={styles.agentsLabel}>
            {s.stackLabel}
          </span>
          <ul className={styles.agentList} aria-labelledby="hero-stack">
            {s.stack.map((name, i) => (
              <Fragment key={name}>
                {i === STACK_BREAK ? <li aria-hidden="true" className={styles.listBreak} /> : null}
                <li className={`${styles.agentItem} ${styles.stackItem}`}>
                  <span className={styles.agentName}>{name}</span>
                </li>
              </Fragment>
            ))}
          </ul>
          </div>
          <div className={styles.agentRow}>
          <span id="hero-agentes" className={styles.agentsLabel}>
            {s.agentsLabel}
          </span>
          <ul className={styles.agentList} aria-labelledby="hero-agentes">
            {(h.meta[1] ?? []).map((name, i) => {
              const full = s.agentsFull[name];
              return (
                <Fragment key={name}>
                {i === AGENTS_BREAK ? <li aria-hidden="true" className={styles.listBreak} /> : null}
                <li className={styles.agentItem}>
                  <span className={styles.agentName}>{name}</span>
                  {/* Nome completo à vista (o toque não abre title): curto na tela, inteiro no leitor. */}
                  {full ? (
                    <>
                      <span aria-hidden="true" className={styles.agentFull}>
                        {full.split(",")[0]}
                      </span>
                      <span className="sr-only"> ({full})</span>
                    </>
                  ) : null}
                </li>
                </Fragment>
              );
            })}
          </ul>
          </div>
          <a href={methodHref} className={styles.agentsMore}>
            {s.agentsMore}
            <span className="sr-only"> {s.agentsMoreSr}</span>
            <Glyph dir="right" />
          </a>
        </div>

        {/* Números numa grade de 3 colunas iguais (número grande, rótulo curto embaixo). */}
        <div className={styles.proofBlock}>
          <ul className={styles.proof}>
            {s.proof.map((item) => (
              <li key={item.label}>
                <span className={styles.proofValue}>{item.value}</span>
                {item.labelShort ? (
                  <span className={styles.proofLabel}>
                    <span className={styles.posLong}>{item.label}</span>
                    <span className={styles.posShort}>{item.labelShort}</span>
                  </span>
                ) : (
                  <span className={styles.proofLabel}>{item.label}</span>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.ctas}>
          <a href={workHref} className={`btn btn-primary btn-lg ${styles.ctaPrimary}`}>
            {s.ctaWork}
            <Glyph dir="down" />
          </a>
          <HeroTerminalButton label={s.ctaTerminal} hint={s.ctaTerminalHint} className={`btn btn-terminal btn-lg ${styles.ctaGhost}`} />
          <a href={contactHref} className={`btn-link ${styles.ctaLink}`} data-contact="">
            {s.ctaContact}
            <Glyph dir="right" />
          </a>
          {h.links.cv ? (
            <a href={h.links.cv.href} className={`btn-link ${styles.ctaLink}`}>
              {h.links.cv.label}
              <Glyph dir="out" />
            </a>
          ) : null}
          <span className={styles.ctaSocial}>
            <a
              href={h.links.linkedin.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`btn btn-ghost btn-sm btn-icon ${styles.iconBtn}`}
              aria-label={h.links.linkedin.label}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
                <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.6h.06c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.77 2.5 4.77 5.76v5.59h-4v-4.96c0-1.18-.02-2.7-1.7-2.7-1.7 0-1.96 1.28-1.96 2.61v5.05h-4v-11Z" />
              </svg>
            </a>
            <a
              href={h.links.github.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`btn btn-ghost btn-sm btn-icon ${styles.iconBtn}`}
              aria-label={h.links.github.label}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
                <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.1-1.47-1.1-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.3 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
              </svg>
            </a>
          </span>
        </div>

      </div>

      {/* Depois do texto no DOM: na tabulação, os CTAs vêm antes da pilha interativa. */}
      <HeroStack strings={s.archStack} lang={lang} backdrop={<HeroBlueprint lang={lang} />} />

    </section>
  );
}
