import { content } from "@/content";
import { caseDates, isoDateTime, knowsAbout, sameAs, seo } from "@/content/seo";
import type { CaseId } from "@/content/types";
import { absoluteUrl, getPath, htmlLang, ogImage, siteUrl, type Locale } from "@/lib/i18n";

/**
 * Dados estruturados (schema.org em JSON-LD), conforme o guia do Next 16
 * (node_modules/next/dist/docs/01-app/02-guides/json-ld.md): um <script> por página,
 * com "<" escapado. Só dados públicos: nada de e-mail, cliente interno ou repositório
 * privado. Os ids (#person, #website) ligam as páginas num grafo só.
 */

const personId = `${siteUrl}/#person`;
const websiteId = `${siteUrl}/#website`;
/** @id no mesmo formato de #person e #website: URL + "/#" + fragmento, em toda página. */
const nodeId = (url: string, fragment: string) => `${url.replace(/\/$/, "")}/#${fragment}`;

type Json = Record<string, unknown>;

export function JsonLd({ data }: { data: Json }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

function person(lang: Locale): Json {
  return {
    "@type": "Person",
    "@id": personId,
    name: content[lang].site.author,
    url: siteUrl,
    jobTitle: seo[lang].jobTitle,
    description: content[lang].home.hero.positioningShort,
    knowsAbout,
    sameAs,
  };
}

function website(lang: Locale): Json {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    url: siteUrl,
    name: content[lang].site.name,
    // Sem description: o nó é o mesmo (@id) em /, em /en e nos estudos, e a descrição
    // localizada fica no ProfilePage de cada idioma (duas definições não brigam).
    inLanguage: [htmlLang.pt, htmlLang.en],
    publisher: { "@id": personId },
  };
}

/** Home: WebSite + Person + ProfilePage (a página é o perfil da pessoa). */
export function homeJsonLd(lang: Locale): Json {
  const url = absoluteUrl(getPath("home", lang));
  return {
    "@context": "https://schema.org",
    "@graph": [
      website(lang),
      person(lang),
      {
        "@type": "ProfilePage",
        "@id": nodeId(url, "page"),
        url,
        name: content[lang].meta.home.title,
        description: seo[lang].home.description,
        inLanguage: htmlLang[lang],
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": personId },
        about: { "@id": personId },
        image: absoluteUrl(ogImage("home", lang).url),
        dateModified: isoDateTime(latestUpdateIso()),
      },
    ],
  };
}

/** Estudo de caso: Article + BreadcrumbList. */
export function caseJsonLd(lang: Locale, id: CaseId): Json {
  const c = content[lang];
  const url = absoluteUrl(getPath(id, lang));
  const home = absoluteUrl(getPath("home", lang));
  const s = seo[lang];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": nodeId(url, "article"),
        headline: c.cases[id].meta.title,
        description: s.cases[id].description,
        url,
        mainEntityOfPage: url,
        inLanguage: htmlLang[lang],
        image: absoluteUrl(ogImage(id, lang).url),
        datePublished: isoDateTime(caseDates[id].publishedIso),
        dateModified: isoDateTime(caseDates[id].updatedIso),
        articleSection: s.cases[id].section,
        author: { "@id": personId, "@type": "Person", name: c.site.author, url: siteUrl },
        publisher: { "@id": personId },
        isPartOf: { "@id": websiteId },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: s.breadcrumbHome, item: home },
          { "@type": "ListItem", position: 2, name: c.cases[id].header.title, item: url },
        ],
      },
      person(lang),
    ],
  };
}

/** Data da revisão mais recente do conteúdo (estudos, termos, privacidade). */
export function latestUpdateIso(): string {
  const dates = [
    ...Object.values(caseDates).map((d) => d.updatedIso),
    content.pt.legal.terms.updatedIso,
    content.pt.legal.privacy.updatedIso,
    content.pt.footer.updatedIso,
  ];
  return dates.sort().at(-1)!;
}
