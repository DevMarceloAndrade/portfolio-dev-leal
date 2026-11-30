import { workIdFromSlug } from "@/lib/i18n";
import { ogContentType, ogSize, renderCaseOg } from "@/lib/og";

const LANG = "pt" as const;

export const alt = "Estudo de caso de Marcelo Leal: título e resumo do estudo.";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return renderCaseOg(LANG, workIdFromSlug(slug, LANG));
}
