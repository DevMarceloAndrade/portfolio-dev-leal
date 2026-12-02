import { buildTerminalCareer } from "@/components/terminal/terminal-data";
import { hasLocale, locales } from "@/lib/i18n";

/*
 * Cargo atual e trajetória para os comandos `whoami` e `timeline` do terminal.
 * Ficam fora do payload das páginas (o terminal busca isto depois de montar),
 * para que o HTML dos estudos não carregue o nome do empregador.
 */

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function GET(_request: Request, { params }: RouteContext<"/api/terminal/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) return new Response(null, { status: 404 });
  return Response.json(buildTerminalCareer(lang), {
    headers: { "X-Robots-Tag": "noindex" },
  });
}
