import type { MetadataRoute } from "next";
import { content } from "@/content";
import { caseDates, isoDateTime } from "@/content/seo";
import { absoluteUrl, getLanguagePaths, htmlLang, locales, ogImage, pageKeys, type PageKey } from "@/lib/i18n";
import { latestUpdateIso } from "@/lib/json-ld";

/** Data da última revisão do conteúdo de cada página (não a do build), no mesmo formato
 *  ISO com fuso do JSON-LD e do og:article (a home usa a mesma data do rodapé). */
function lastModified(page: PageKey): string {
  if (page === "home") return isoDateTime(latestUpdateIso());
  if (page === "terms") return isoDateTime(content.pt.legal.terms.updatedIso);
  if (page === "privacy") return isoDateTime(content.pt.legal.privacy.updatedIso);
  return isoDateTime(caseDates[page].updatedIso);
}

export default function sitemap(): MetadataRoute.Sitemap {
  return pageKeys.flatMap((page) => {
    const paths = getLanguagePaths(page);
    // Os mesmos alternates do <head>, inclusive o x-default (PT).
    const languages = {
      [htmlLang.pt]: absoluteUrl(paths.pt),
      [htmlLang.en]: absoluteUrl(paths.en),
      "x-default": absoluteUrl(paths.pt),
    };
    const isLegal = page === "terms" || page === "privacy";

    return locales.map((lang) => ({
      url: absoluteUrl(paths[lang]),
      lastModified: lastModified(page),
      changeFrequency: isLegal ? ("yearly" as const) : ("monthly" as const),
      priority: page === "home" ? 1 : isLegal ? 0.2 : 0.8,
      alternates: { languages },
      // A imagem social da página (o Google Imagens lê a extensão image: do sitemap).
      ...(isLegal ? {} : { images: [absoluteUrl(ogImage(page, lang).url)] }),
    }));
  });
}
