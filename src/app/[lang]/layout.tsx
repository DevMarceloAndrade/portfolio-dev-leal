import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { DeferredGtm } from "@/components/chrome/deferred-gtm";
import { content } from "@/content";
import { SiteChrome } from "@/components/chrome/site-chrome";
import { fontVariables } from "@/lib/fonts";
import { hasLocale, htmlLang, locales, ogLocale, siteUrl } from "@/lib/i18n";
import "../globals.css";
// CSS só dos estudos (diagrama, figura com lightbox) no chunk do layout: o
// prefetch dos estudos pelos links da home pré-carregava um CSS que a home não
// usa, e o navegador avisava no console. São ~9 KB sem compressão.
import "@/components/diagram.module.css";
import "@/components/figure-zoom.module.css";
// Mesmo motivo: os divisores só existem na home, e o chunk próprio (3 KB) era
// pré-carregado nos estudos e virava um CSS a mais bloqueando a renderização.
import "@/components/home/divider.module.css";
import "@/components/home/method.module.css";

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
  themeColor: "#05060b",
  colorScheme: "dark",
  // Teclado virtual encolhe o layout (e o dvh): o prompt do terminal e a saída ficam acima dele.
  interactiveWidget: "resizes-content",
};

/**
 * Com `inlineCss`, o CSS da página chega num <style data-href="a.css b.css …">, sem
 * <link>. O prefetch de outra rota e os componentes carregados sob demanda pedem as
 * mesmas folhas por <link rel=stylesheet href>, e nem o React nem o runtime do Turbopack
 * as acham no <style>: a folha global (≈110 KB, com os @font-face) entrava de novo no
 * meio da rolagem e o navegador refazia o layout da página inteira ("Fonts changed",
 * 60–90 ms num quadro). Um <link> desativado por href inlinado marca a folha como já
 * presente: os dois o encontram e não inserem nada. Desativado, não baixa nem aplica.
 */
const MARK_INLINED_CSS = `document.querySelectorAll("style[data-href]").forEach(function(s){s.getAttribute("data-href").split(" ").forEach(function(h){if(!h||document.querySelector('link[rel="stylesheet"][href="'+h+'"]'))return;var l=document.createElement("link");l.rel="stylesheet";l.href=h;l.disabled=true;l.setAttribute("data-inlined","");document.head.appendChild(l)})})`;

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  return (
    <html lang={htmlLang[lang]} className={fontVariables} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: MARK_INLINED_CSS }} />
        {/* Sem JS, nada fica preso no estado inicial das animações de entrada. */}
        <noscript>
          <style>{"[data-reveal]{opacity:1!important;transform:none!important;filter:none!important;clip-path:none!important}"}</style>
        </noscript>
        {/* GTM adiado; o GA4 (G-W09Q9BNGBR) é disparado pela tag configurada dentro deste container. */}
        <DeferredGtm id="GTM-M6D4ZBFG" />
        <SiteChrome lang={lang}>{children}</SiteChrome>
      </body>
    </html>
  );
}
