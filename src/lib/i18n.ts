import type { Metadata } from "next";
import { content } from "@/content";
import { caseDates, isoDateTime, seo } from "@/content/seo";
import type { CaseId } from "@/content/types";
import brandMark from "@/lib/brand-mark.json";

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

/**
 * Imagem social de uma página: a do estudo (gerada em trabalho|work/[slug]/opengraph-image)
 * ou a do idioma (gerada em [lang]/opengraph-image). A URL é a pública: PT sem prefixo
 * (/opengraph-image, /trabalho/<slug>/opengraph-image; o proxy reescreve para /pt/…) e EN
 * em /en/…, igual às páginas. O alt é por idioma e por página.
 */
export function ogImage(page: PageKey, lang: Locale): { url: string; width: number; height: number; alt: string; type: string } {
  const s = seo[lang];
  const base = { width: 1200, height: 630, type: "image/png" };
  const prefix = content[lang].paths.base;
  if (isWorkId(page)) {
    const c = content[lang];
    const v = ogVersion([s.cases[page], c.cases[page].header]);
    return { ...base, url: `${prefix}/${c.paths.workSegment}/${workSlug(page, lang)}/opengraph-image?v=${v}`, alt: s.cases[page].ogAlt };
  }
  const v = ogVersion([s.home, content[lang].home.hero.name]);
  return { ...base, url: `${prefix}/opengraph-image?v=${v}`, alt: page === "home" ? s.home.ogAlt : s.pageOgAlt };
}

/**
 * Revisão do desenho das imagens OG (src/lib/og.tsx): suba ao mudar o layout delas sem
 * mudar texto. O texto e a marca já entram no hash sozinhos.
 */
const OG_DESIGN_REV = 6;

/**
 * Versão da URL da imagem social: hash curto (FNV-1a) do que a imagem desenha (título,
 * resumo, métrica, a marca) e da revisão do desenho. LinkedIn, X, Slack e WhatsApp guardam
 * a imagem pela URL por dias; com a versão, um texto novo vira URL nova. É estável entre
 * builds enquanto nada disso mudar, então o cache dos crawlers continua valendo.
 */
function ogVersion(parts: unknown[]): string {
  const str = JSON.stringify([OG_DESIGN_REV, brandMark, ...parts]);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** Descrição curta (≤ 160) da página: a de seo.ts na home e nos estudos, a do conteúdo nas demais. */
export function pageDescription(page: PageKey, lang: Locale, fallback: string): string {
  if (page === "home") return seo[lang].home.description;
  if (isWorkId(page)) return seo[lang].cases[page].description;
  return fallback;
}

/**
 * Metadata comum de uma página: título, descrição, alternates, Open Graph e Twitter.
 * As imagens são declaradas aqui (e não só pelo arquivo opengraph-image) para levar o
 * alt no idioma da página: quando o nível declara openGraph.images, o Next não aplica
 * a imagem do arquivo por cima.
 */
export function pageMetadata(
  page: PageKey,
  lang: Locale,
  meta: { title: string; description: string },
  options: { absoluteTitle?: boolean } = {},
): Metadata {
  const url = absoluteUrl(getPath(page, lang));
  const description = pageDescription(page, lang, meta.description);
  const image = ogImage(page, lang);
  const article = isWorkId(page)
    ? {
        type: "article" as const,
        publishedTime: isoDateTime(caseDates[page].publishedIso),
        modifiedTime: isoDateTime(caseDates[page].updatedIso),
        authors: [siteUrl],
        section: seo[lang].cases[page].section,
      }
    : { type: "website" as const };
  return {
    title: options.absoluteTitle ? { absolute: meta.title } : meta.title,
    description,
    alternates: getAlternates(page, lang),
    openGraph: {
      ...article,
      url,
      title: meta.title,
      description,
      siteName: content[lang].site.name,
      locale: ogLocale[lang],
      alternateLocale: [ogLocale[otherLocale(lang)]],
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description,
      images: [{ url: image.url, alt: image.alt }],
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
