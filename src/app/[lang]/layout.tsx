import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { GoogleTagManager } from "@next/third-parties/google";
import { content } from "@/content";
import { fontVariables, themeScript } from "@/lib/fonts";
import { hasLocale, htmlLang, locales, ogLocale, siteUrl } from "@/lib/i18n";
import "../globals.css";

// Só "pt" e "en": qualquer outro primeiro segmento (ex.: /foo.png) fica sem
// rota e cai no global-not-found, renderizado no servidor.
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  // metadataBase vale até para idioma inválido: o 404 nunca resolve imagens contra localhost.
  if (!hasLocale(lang)) return { metadataBase: new URL(siteUrl) };
  const c = content[lang];

  return {
    metadataBase: new URL(siteUrl),
    title: { default: c.meta.home.title, template: c.meta.titleTemplate },
    description: c.meta.home.description,
    applicationName: c.site.name,
    authors: [{ name: c.site.author, url: siteUrl }],
    creator: c.site.author,
    openGraph: {
      type: "website",
      siteName: c.site.name,
      locale: ogLocale[lang],
      alternateLocale: locales.filter((l) => l !== lang).map((l) => ogLocale[l]),
      title: c.meta.home.title,
      description: c.meta.home.description,
    },
    twitter: {
      card: "summary_large_image",
      title: c.meta.home.title,
      description: c.meta.home.description,
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f1ea" },
    { media: "(prefers-color-scheme: dark)", color: "#14130f" },
  ],
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  return (
    <html
      lang={htmlLang[lang]}
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      {/* O GA4 (G-W09Q9BNGBR) é disparado pela tag configurada dentro deste container. */}
      <GoogleTagManager gtmId="GTM-M6D4ZBFG" />
      <body>
        <a className="skip-link" href="#conteudo">
          {content[lang].nav.skipToContent}
        </a>
        {children}
      </body>
    </html>
  );
}
