import type { Metadata } from "next";
import { content } from "@/content";
import type { CaseId } from "@/content/types";

/**
 * Roteamento por idioma sem biblioteca.
 *
 * Internamente toda página vive em `src/app/[lang]/...`. O PT é o padrão e é
 * servido sem prefixo: o `src/proxy.ts` reescreve `/termos` para `/pt/termos`
 * e redireciona `/pt/*` para `/*`. O EN é servido com prefixo: `/en/terms`.
 * Os segmentos e slugs mudam por idioma (trabalho/work, termos/terms...) e vêm
 * do dicionário em `src/content/`, que é a fonte única.
 */

export const locales = ["pt", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "pt";

export const siteUrl = "https://marceloandradedev.vercel.app";

/** Valor de `<html lang>` e de `hreflang` por idioma. */
export const htmlLang: Record<Locale, string> = { pt: "pt-BR", en: "en" };

/** Valor de `og:locale` por idioma. */
export const ogLocale: Record<Locale, string> = { pt: "pt_BR", en: "en_US" };

export function hasLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function otherLocale(lang: Locale): Locale {
  return lang === "pt" ? "en" : "pt";
}

/** Estudos de caso, na ordem do índice. A chave é estável; o slug muda por idioma. */
export const workIds: CaseId[] = content.pt.caseOrder;
export type WorkId = CaseId;

export type PageKey = "home" | "terms" | "privacy" | WorkId;

export const pageKeys: PageKey[] = ["home", ...workIds, "terms", "privacy"];

function isWorkId(page: PageKey): page is WorkId {
  return (workIds as string[]).includes(page);
}

/** Slug do estudo no idioma. */
export function workSlug(id: WorkId, lang: Locale): string {
  return content[lang].cases[id].slug;
}

/**
 * Caminho público de uma página, já com o prefixo do idioma.
 * getPath("mapa-de-projeto", "pt") -> "/trabalho/mapa-de-projeto"
 * getPath("mapa-de-projeto", "en") -> "/en/work/project-map"
 * getPath("home", "pt") -> "/"
 */
export function getPath(page: PageKey, lang: Locale): string {
  const c = content[lang];
  if (page === "home") return c.paths.home;
  if (isWorkId(page)) return `${c.paths.base}/${c.paths.workSegment}/${workSlug(page, lang)}`;
  return page === "terms" ? c.paths.terms : c.paths.privacy;
}

/** Caminho da home com a âncora de uma seção: "/#metodo", "/en#method". */
export function sectionHref(lang: Locale, anchor: string): string {
  const home = content[lang].paths.home;
  return `${home === "/" ? "/" : home}#${anchor}`;
}

/** URL absoluta a partir de um caminho público. */
export function absoluteUrl(path: string): string {
  return path === "/" ? siteUrl : `${siteUrl}${path}`;
}

/** Encontra o estudo de caso pelo slug do idioma. */
export function workIdFromSlug(slug: string, lang: Locale): WorkId | undefined {
  return workIds.find((id) => workSlug(id, lang) === slug);
}

/** Caminhos públicos da mesma página em todos os idiomas. */
export function getLanguagePaths(page: PageKey): Record<Locale, string> {
  return { pt: getPath(page, "pt"), en: getPath(page, "en") };
}

/**
 * `alternates` para o Metadata: canonical do idioma atual, hreflang dos dois
 * idiomas e x-default apontando para o PT.
 */
export function getAlternates(page: PageKey, lang: Locale): NonNullable<Metadata["alternates"]> {
  const paths = getLanguagePaths(page);

  return {
    canonical: absoluteUrl(paths[lang]),
    languages: {
      [htmlLang.pt]: absoluteUrl(paths.pt),
      [htmlLang.en]: absoluteUrl(paths.en),
      "x-default": absoluteUrl(paths.pt),
    },
  };
}

/** Metadata comum de uma página: título, descrição, alternates e Open Graph. */
export function pageMetadata(
  page: PageKey,
  lang: Locale,
  meta: { title: string; description: string },
  options: { absoluteTitle?: boolean; type?: "website" | "article"; ogImage?: boolean } = {},
): Metadata {
  const url = absoluteUrl(getPath(page, lang));
  // Páginas sem opengraph-image próprio (termos, privacidade) usam a imagem do
  // idioma. As rotas internas /pt e /en servem a imagem; o proxy não as reescreve.
  const images = options.ogImage
    ? [{ url: `/${lang}/opengraph-image`, width: 1200, height: 630, alt: content[lang].meta.home.ogAlt ?? content[lang].site.name }]
    : undefined;
  return {
    title: options.absoluteTitle ? { absolute: meta.title } : meta.title,
    description: meta.description,
    alternates: getAlternates(page, lang),
    openGraph: {
      type: options.type ?? "website",
      url,
      title: meta.title,
      description: meta.description,
      siteName: content[lang].site.name,
      locale: ogLocale[lang],
      alternateLocale: [ogLocale[otherLocale(lang)]],
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      ...(images ? { images: [{ url: `/${lang}/twitter-image`, alt: images[0]?.alt }] } : {}),
    },
  };
}

/**
 * Caminho PT de um segmento só (/termos, /privacidade). O roteador do cliente
 * tende a prever esses caminhos como /[lang] (lang="termos"), porque o PT não
 * tem prefixo na URL, e o prefetch especulativo volta 404. Para esses links o
 * prefetch fica desligado; a navegação continua no cliente.
 */
export function isSingleSegmentPtPath(href: string): boolean {
  return /^\/[^/#?]+$/.test(href) && !locales.some((l) => href === `/${l}`);
}
