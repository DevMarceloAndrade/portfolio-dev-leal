import { siteIcons } from "@/lib/site-icons";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { SiteChrome } from "@/components/chrome/site-chrome";
import { NotFoundView } from "@/components/not-found-view";
import { content } from "@/content";
import { fontVariables } from "@/lib/fonts";
import { defaultLocale, hasLocale, htmlLang, siteUrl, type Locale } from "@/lib/i18n";
import "./globals.css";

/*
 * 404 de qualquer caminho sem rota. O layout de [lang] tem o segmento dinâmico
 * no topo, então o Next não compõe um 404 a partir dele: sem este arquivo, a
 * resposta saía do servidor com <html> vazio e o conteúdo só aparecia depois
 * da hidratação. O idioma vem do cabeçalho que o proxy grava (x-site-locale).
 */

async function currentLocale(): Promise<Locale> {
  const value = (await headers()).get("x-site-locale") ?? "";
  return hasLocale(value) ? value : defaultLocale;
}

export async function generateMetadata(): Promise<Metadata> {
  const c = content[await currentLocale()];
  return {
    metadataBase: new URL(siteUrl),
    icons: siteIcons,
    // Sem layout acima, o template do título não chega aqui: aplicado à mão.
    title: c.meta.titleTemplate.replace("%s", c.meta.notFound.title),
    description: c.meta.notFound.description,
    robots: { index: false, follow: true },
  };
}

// O mesmo do layout de [lang]: barra do navegador escura no 404.
export const viewport: Viewport = {
  themeColor: "#05060b",
  colorScheme: "dark",
};

export default async function GlobalNotFound() {
  const lang = await currentLocale();

  return (
    <html lang={htmlLang[lang]} className={fontVariables}>
      <body>
        <SiteChrome lang={lang} boot={false}>
          <NotFoundView lang={lang} />
        </SiteChrome>
      </body>
    </html>
  );
}
