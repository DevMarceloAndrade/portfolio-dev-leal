import type { CaseId, Locale, SiteContent } from "./types";
import { pt } from "./pt";
import { en } from "./en";

export type * from "./types";

export const content: Record<Locale, SiteContent> = { pt, en };

export function getContent(locale: Locale): SiteContent {
  return content[locale];
}

/** Caminho de um estudo de caso no idioma: "/trabalho/<slug>" ou "/en/work/<slug>". */
export function casePath(locale: Locale, id: CaseId): string {
  const c = content[locale];
  return `${c.paths.base}/${c.paths.workSegment}/${c.cases[id].slug}`;
}

/** Caminho equivalente no outro idioma, para o seletor PT/EN e hreflang. */
export function alternateCasePath(locale: Locale, id: CaseId): string {
  return casePath(locale === "pt" ? "en" : "pt", id);
}
