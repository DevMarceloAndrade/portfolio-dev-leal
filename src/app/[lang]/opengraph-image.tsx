import { locales } from "@/lib/i18n";
import { ogContentType, ogSize, renderSiteOg } from "@/lib/og";

/*
 * Imagem social da home (e de termos e privacidade), uma por idioma, gerada no build.
 * O alt localizado vai no metadata de cada página (pageMetadata em src/lib/i18n.ts),
 * que declara openGraph.images e twitter.images; este alt é só o padrão do arquivo.
 */
export const alt = "Marcelo Leal, full-stack developer / desenvolvedor full stack.";
export const size = ogSize;
export const contentType = ogContentType;
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return renderSiteOg(lang);
}
