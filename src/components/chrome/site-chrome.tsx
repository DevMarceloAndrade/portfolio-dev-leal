import type { ReactNode } from "react";
import { content } from "@/content";
import { chrome } from "@/content/chrome";
import {
  getPath,
  isSingleSegmentPtPath,
  otherLocale,
  pageKeys,
  sectionHref,
  type Locale,
} from "@/lib/i18n";
import { BootSequence } from "../boot-sequence";
import { CommandPalette } from "../command-palette";
import { Terminal } from "../terminal/terminal";
import { TerminalProvider } from "../terminal/terminal-provider";
import { MotionProvider } from "../fx/motion-provider";
import { AnimationPauser } from "./animation-pauser";
import { CursorGlow } from "./cursor-glow";
import { CvWarmup } from "./cv-warmup";
import { ScrollCalm } from "./scroll-calm";
import { ProgressBar } from "./progress-bar";
import { SiteFooter } from "./site-footer";
import { SiteHeader, type AlternateLink } from "./site-header";

/**
 * Casca global de todas as páginas: provider do terminal/paleta, barra de
 * progresso, spotlight do cursor, header, overlays e rodapé. O <main> fica
 * com cada página (PageShell). Usada pelo layout de [lang] e pelo
 * global-not-found (este sem boot).
 */
export function SiteChrome({ lang, children, boot = true }: { lang: Locale; children: ReactNode; boot?: boolean }) {
  const c = content[lang];
  const target = otherLocale(lang);
  const s = chrome[lang];

  // Caminho público deste idioma → equivalente no outro. Calculado no servidor
  // para não levar o dicionário inteiro ao bundle do header.
  const alternates: Record<string, AlternateLink> = {};
  for (const key of pageKeys) {
    const href = getPath(key, target);
    alternates[getPath(key, lang)] = { href, prefetch: !isSingleSegmentPtPath(href) };
  }

  return (
    <TerminalProvider lang={lang}>
      <MotionProvider>
      <a className="skip-link" href="#conteudo">
        {c.nav.skipToContent}
      </a>
      <ProgressBar label={s.progress} />
      <CursorGlow />
      <AnimationPauser />
      <CvWarmup />
      <ScrollCalm />
      <SiteHeader
        name={c.site.name}
        homeHref={getPath("home", lang)}
        homeAriaLabel={c.nav.homeAriaLabel}
        primaryAriaLabel={c.nav.primaryAriaLabel}
        nav={c.nav.items.map((item) => ({
          id: item.id,
          label: item.label,
          anchor: c.sectionAnchors[item.id],
          href: sectionHref(lang, c.sectionAnchors[item.id]),
        }))}
        contact={{ label: c.nav.contactCta, href: sectionHref(lang, c.sectionAnchors.contato) }}
        language={{
          label: c.nav.language.label,
          current: lang.toUpperCase(),
          ariaLabel: c.nav.language.ariaLabel,
          htmlLang: content[target].htmlLang,
        }}
        social={[c.home.hero.links.linkedin, c.home.hero.links.github].map((l) => ({ label: l.label, href: l.href }))}
        alternates={alternates}
        strings={s}
      />
      {children}
      <SiteFooter lang={lang} />
      <Terminal lang={lang} variant="overlay" />
      <CommandPalette lang={lang} />
      {boot ? <BootSequence lang={lang} /> : null}
      </MotionProvider>
    </TerminalProvider>
  );
}
