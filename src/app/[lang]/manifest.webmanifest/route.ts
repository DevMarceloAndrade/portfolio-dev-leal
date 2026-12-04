import { hasLocale } from "@/lib/i18n";
import { buildManifest } from "@/lib/manifest";

/*
 * Manifest do EN em /en/manifest.webmanifest (o do PT é o arquivo de metadados da raiz,
 * src/app/manifest.ts). Gerado no build; /pt/manifest.webmanifest não existe (404).
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ lang: "en" }];
}

export async function GET(_request: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang) || lang !== "en") return new Response(null, { status: 404 });
  return new Response(JSON.stringify(buildManifest(lang)), {
    headers: { "content-type": "application/manifest+json; charset=utf-8" },
  });
}
