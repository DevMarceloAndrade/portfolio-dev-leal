import { casePath, content } from "@/content";
import { heroStrings } from "@/content/hero";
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

export type TerminalTimelineItem = {
  period: string;
  role: string;
  org?: string;
  summary: string;
  projects?: { title: string; items: { label: string; what: string; tags: string[]; highlight?: boolean }[] };
};

/**
 * Cargo atual e trajetória (com o nome do empregador). Não vai no payload das
 * páginas: o terminal busca em `careerUrl` quando monta, para que o HTML dos
 * estudos não carregue o nome da empresa (ver src/app/api/terminal/[lang]).
 */
export type TerminalCareer = {
  current: string;
  timeline: TerminalTimelineItem[];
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
    /** "full stack na SGA desde 2026": vai na 1ª linha do whoami, junto do nome. */
    current: string;
    meta: string[][];
    links: LinkOut[];
  };
  cases: TerminalCase[];
  stack: { title: string; body: string }[];
  /** Endereço de `TerminalCareer`; `career` chega dele, depois de montar. */
  careerUrl: string;
  career?: TerminalCareer;
  agents: {
    legend: { ok: string; testing: string };
    items: { id: string; name: string; short: string; status: "ok" | "testing"; roles: string[]; where: { context: string; text: string }[] }[];
    note: string;
    methodHref: string;
  };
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
  terminalCommands: { cmd: string; label: string; keywords?: string }[];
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
      // A linha "stack" é a mesma do hero (uma fonte só); as outras trazem o detalhe extra.
      meta: [heroStrings[lang].stack, ...h.hero.meta.slice(1)],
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
        period: e.period ?? "",
        result: e.result,
        tags: e.tags,
        href: casePath(lang, e.caseId),
      };
    }),
    stack: h.stack.groups.map((g) => ({ title: g.title, body: g.body })),
    careerUrl: `/api/terminal/${lang}`,
    agents: {
      legend: h.method.agents.legend,
      items: h.method.agents.items.map((a) => ({ id: a.id, name: a.name, short: a.short, status: a.status, roles: a.roles, where: a.where })),
      note: h.method.agents.note,
      methodHref: sectionHref(lang, c.sectionAnchors.metodo),
    },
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

export function buildTerminalCareer(lang: Locale): TerminalCareer {
  const h = content[lang].home;
  return {
    current: h.hero.current,
    timeline: h.trajectory.items.map((t) => ({
      period: t.period,
      role: t.role,
      org: t.org,
      summary: t.summary,
      projects: t.projects
        ? {
            title: t.projects.title,
            items: t.projects.items.map((p) => ({ label: p.label, what: p.what, tags: p.tags, highlight: p.highlight })),
          }
        : undefined,
    })),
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
      period: e.period ?? "",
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
      {
        cmd: t.aliases.agents[0],
        label: `${t.aliases.agents[0]} — ${t.descriptions.agents}`,
        keywords: `${t.aliases.agents.join(" ")} ${h.method.agents.items.map((a) => a.name).join(" ")} ia ai openclaude`,
      },
      {
        cmd: t.aliases.mcp[0],
        label: `${t.aliases.mcp[0]} — ${t.descriptions.mcp}`,
        keywords: "mcp brief show rules map hooks sandbox bwrap seccomp stdio",
      },
      {
        cmd: t.aliases.memory[0],
        label: `${t.aliases.memory[0]} — ${t.descriptions.memory}`,
        keywords: "memory bank memoria sqlite fts5 staging git gitlab mr",
      },
      { cmd: "stack", label: `stack — ${t.descriptions.stack}` },
      { cmd: t.aliases.timeline[0], label: `${t.aliases.timeline[0]} — ${t.descriptions.timeline}` },
      { cmd: `${q} ${h.query.initialQuery}`, label: `${q} ${h.query.initialQuery}` },
    ],
  };
}
