import { casePath, content } from "@/content";
import { focoShowcase } from "@/content/showcase";
import { paletteStrings, terminalStrings, type PaletteStrings, type TerminalStrings } from "@/content/terminal";
import { getPath, otherLocale, pageKeys, sectionHref, type Locale } from "@/lib/i18n";

/*
 * Monta, no servidor, só o que o terminal e a paleta precisam do dicionário.
 * Assim o client component não importa `@/content` (os dois idiomas inteiros)
 * e recebe um objeto pequeno por props.
 */

export type LinkOut = { label: string; href: string; external?: boolean };

export type TerminalCase = {
  id: string;
  number: string;
  slug: string;
  /** Tudo que `open` aceita para este estudo: slugs dos dois idiomas, id e número. */
  matches: string[];
  title: string;
  period: string;
  result: string;
  tags: string[];
  href: string;
};

export type TerminalData = {
  lang: Locale;
  other: Locale;
  strings: TerminalStrings;
  homePath: string;
  /** Caminho público neste idioma → caminho equivalente no outro. */
  alternates: Record<string, string>;
  profile: {
    name: string;
    role: string;
    positioning: string;
    current: string;
    meta: string[][];
    links: LinkOut[];
  };
  cases: TerminalCase[];
  stack: { title: string; body: string }[];
  timeline: { period: string; role: string; org?: string; summary: string }[];
  contact: { lead: string; links: LinkOut[]; href: string };
  query: { initial: string; suggestions: string[] };
};

export type PaletteData = {
  lang: Locale;
  strings: PaletteStrings;
  homePath: string;
  alternates: Record<string, string>;
  sections: { id: string; label: string; anchor: string; href: string }[];
  cases: { id: string; number: string; title: string; period: string; href: string }[];
  /** Abas da vitrine do Foco como destinos ("Foco › Portal do cliente"). */
  showcase: { id: string; label: string; href: string }[];
  contactHref: string;
  querySample: string;
  terminalCommands: { cmd: string; label: string }[];
};

function alternatesFor(lang: Locale): Record<string, string> {
  const target = otherLocale(lang);
  const map: Record<string, string> = {};
  for (const key of pageKeys) map[getPath(key, lang)] = getPath(key, target);
  return map;
}

export function buildTerminalData(lang: Locale): TerminalData {
  const c = content[lang];
  const h = c.home;
  const other = otherLocale(lang);
  return {
    lang,
    other,
    strings: terminalStrings[lang],
    homePath: getPath("home", lang),
    alternates: alternatesFor(lang),
    profile: {
      name: h.hero.name,
      role: h.hero.role,
      positioning: h.hero.positioning,
      current: h.hero.current,
      meta: h.hero.meta,
      links: [h.hero.links.linkedin, h.hero.links.github].map((l) => ({ label: l.label, href: l.href, external: true })),
    },
    cases: h.work.entries.map((e) => {
      const slug = c.cases[e.caseId].slug;
      const otherSlug = content[other].cases[e.caseId].slug;
      return {
        id: e.caseId,
        number: e.number,
        slug,
        matches: Array.from(new Set([slug, otherSlug, e.caseId, e.number, String(Number(e.number))])),
        title: e.title,
        period: e.period,
        result: e.result,
        tags: e.tags,
        href: casePath(lang, e.caseId),
      };
    }),
    stack: h.stack.groups.map((g) => ({ title: g.title, body: g.body })),
    timeline: h.trajectory.items.map((t) => ({ period: t.period, role: t.role, org: t.org, summary: t.summary })),
    contact: {
      lead: h.contact.lead,
      links: h.contact.directLinks.map((l) => ({ label: l.label, href: l.href, external: true })),
      href: sectionHref(lang, c.sectionAnchors.contato),
    },
    query: {
      initial: h.query.initialQuery,
      suggestions: h.query.suggestions.map((s) => s.query),
    },
  };
}

export function buildPaletteData(lang: Locale): PaletteData {
  const c = content[lang];
  const h = c.home;
  const t = terminalStrings[lang];
  const q = t.aliases.query[0];
  const sections = c.nav.items.map((item) => ({
    id: item.id,
    label: item.label,
    anchor: c.sectionAnchors[item.id],
    href: sectionHref(lang, c.sectionAnchors[item.id]),
  }));
  sections.splice(sections.length - 1, 0, {
    id: "arquivo",
    label: h.archive.heading.title,
    anchor: c.sectionAnchors.arquivo,
    href: sectionHref(lang, c.sectionAnchors.arquivo),
  });
  return {
    lang,
    strings: paletteStrings[lang],
    homePath: getPath("home", lang),
    alternates: alternatesFor(lang),
    sections,
    cases: h.work.entries.map((e) => ({
      id: e.caseId,
      number: e.number,
      title: e.title,
      period: e.period,
      href: casePath(lang, e.caseId),
    })),
    showcase: focoShowcase.map((tab) => ({
      id: tab.id,
      label: `Foco › ${tab.label[lang]}`,
      href: `${casePath(lang, "foco-contabilidade")}#vitrine-${tab.id}`,
    })),
    contactHref: sectionHref(lang, c.sectionAnchors.contato),
    querySample: `${q} nfse`,
    terminalCommands: [
      { cmd: "whoami", label: `whoami — ${t.descriptions.whoami}` },
      { cmd: t.aliases.projects[0], label: `${t.aliases.projects[0]} — ${t.descriptions.projects}` },
      { cmd: "stack", label: `stack — ${t.descriptions.stack}` },
      { cmd: t.aliases.timeline[0], label: `${t.aliases.timeline[0]} — ${t.descriptions.timeline}` },
      { cmd: `${q} ${h.query.initialQuery}`, label: `${q} ${h.query.initialQuery}` },
    ],
  };
}
