import type { MetadataRoute } from "next";
import { content } from "@/content";
import { absoluteUrl, getLanguagePaths, htmlLang, locales, pageKeys } from "@/lib/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  // Data da última revisão do conteúdo, não a do build.
  const lastModified = new Date(content.pt.footer.updatedIso);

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
      lastModified,
      changeFrequency: isLegal ? ("yearly" as const) : ("monthly" as const),
      priority: page === "home" ? 1 : isLegal ? 0.2 : 0.8,
      alternates: { languages },
    }));
  });
}
