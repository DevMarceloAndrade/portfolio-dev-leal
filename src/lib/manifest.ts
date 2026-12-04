import type { MetadataRoute } from "next";
import { content } from "@/content";
import { seo } from "@/content/seo";
import { getPath, htmlLang, type Locale, workIds } from "@/lib/i18n";

/**
 * Web app manifest por idioma: PT em /manifest.webmanifest (src/app/manifest.ts) e EN em
 * /en/manifest.webmanifest (src/app/[lang]/manifest.webmanifest/route.ts). Quem instala a
 * partir de /en recebe o app em inglês, que abre em /en. Cada layout de [lang] aponta para
 * o seu (metadata.manifest).
 *
 * Ícones gerados por scripts/brand/build-icons.mjs (o mesmo desenho da aba e do header):
 * launcher e tela inicial usam os PNG. Os atalhos levam aos três estudos, cada um com o
 * glifo na cor do estudo (96 px) e um nome curto escrito à mão (seo.ts, appShortName); as
 * capturas (wide e narrow) habilitam o diálogo de instalação completo do Chrome.
 */
export function buildManifest(lang: Locale): MetadataRoute.Manifest {
  const c = content[lang];
  const home = getPath("home", lang);
  const shortTitle = (t: string) => t.replace(/\s*\(.*\)\s*$/, "");
  return {
    id: home,
    name: c.site.author,
    short_name: "M. Leal",
    description: seo[lang].home.description,
    lang: htmlLang[lang],
    dir: "ltr",
    start_url: home,
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#05060b",
    theme_color: "#05060b",
    categories: ["portfolio", "developer", "technology"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: workIds.map((id) => ({
      name: shortTitle(c.cases[id].header.title),
      short_name: seo[lang].cases[id].appShortName,
      description: seo[lang].cases[id].description,
      url: getPath(id, lang),
      icons: [{ src: `/icons/shortcut-${id}-96.png`, sizes: "96x96", type: "image/png" }],
    })),
    screenshots: [
      {
        src: `/screenshots/home-${lang}-wide.webp`,
        sizes: "1280x720",
        type: "image/webp",
        form_factor: "wide",
        label: seo[lang].home.ogAlt,
      },
      {
        src: `/screenshots/home-${lang}-narrow.webp`,
        sizes: "750x1334",
        type: "image/webp",
        form_factor: "narrow",
        label: seo[lang].home.ogAlt,
      },
    ],
  };
}
