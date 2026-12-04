import { workIdFromSlug, workIds, workSlug } from "@/lib/i18n";
import { ogContentType, ogSize, renderCaseOg } from "@/lib/og";

const LANG = "en" as const;

// Gerada no build, uma por estudo. O alt localizado vem do metadata da página.
export const alt = "Marcelo Leal: case study / estudo de caso.";
export const size = ogSize;
export const contentType = ogContentType;
export const dynamicParams = false;

export function generateStaticParams() {
  // Com o lang: a rota de imagem não herda os parâmetros do generateStaticParams do layout.
  return workIds.map((id) => ({ lang: LANG, slug: workSlug(id, LANG) }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return renderCaseOg(LANG, workIdFromSlug(slug, LANG));
}
