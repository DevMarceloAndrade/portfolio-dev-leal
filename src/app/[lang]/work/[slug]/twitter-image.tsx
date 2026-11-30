import { workIdFromSlug } from "@/lib/i18n";
import { ogContentType, ogSize, renderCaseOg } from "@/lib/og";

const LANG = "en" as const;

export const alt = "Case study by Marcelo Leal: title and summary.";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return renderCaseOg(LANG, workIdFromSlug(slug, LANG));
}
