import type { Metadata } from "next";
import { headers } from "next/headers";
import { NotFoundView } from "@/components/not-found-view";
import { content } from "@/content";
import { fontVariables, themeScript } from "@/lib/fonts";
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
    title: c.meta.notFound.title,
    description: c.meta.notFound.description,
  };
}

export default async function GlobalNotFound() {
  const lang = await currentLocale();

  return (
    <html lang={htmlLang[lang]} className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#conteudo">
          {content[lang].nav.skipToContent}
        </a>
        <NotFoundView lang={lang} />
      </body>
    </html>
  );
}
