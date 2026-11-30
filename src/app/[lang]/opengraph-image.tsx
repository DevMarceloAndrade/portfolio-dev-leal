import { ogContentType, ogSize, renderSiteOg } from "@/lib/og";

// O alt é estático por arquivo (não varia por idioma), por isso cita os dois.
export const alt = "Marcelo Leal, desenvolvedor full stack (full-stack developer): índice de estudos de caso.";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return renderSiteOg(lang);
}
