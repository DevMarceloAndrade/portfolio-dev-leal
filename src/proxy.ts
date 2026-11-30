import { NextResponse, type NextRequest } from "next/server";

// Segmentos que só existem num idioma. A página do outro idioma chamaria
// notFound(), e um notFound() sob o layout de [lang] sai do servidor vazio;
// mandando para um caminho sem rota, quem responde é o global-not-found.
// Espelha os nomes das pastas em src/app/[lang].
const ONLY_PT = new Set(["trabalho", "termos", "privacidade"]);
const ONLY_EN = new Set(["work", "terms", "privacy"]);
const NO_ROUTE = "/_sem-rota";

function firstSegment(path: string): string {
  return path.split("/")[1] ?? "";
}

function withLocale(request: NextRequest, locale: "pt" | "en") {
  const headers = new Headers(request.headers);
  headers.set("x-site-locale", locale);
  return { request: { headers } };
}

/**
 * PT é o idioma padrão e não tem prefixo na URL pública.
 * - `/pt` e `/pt/*` redirecionam (308) para a versão sem prefixo.
 * - `/en` e `/en/*` seguem direto para `src/app/[lang]`.
 * - Qualquer outro caminho é reescrito para `/pt/*` internamente.
 * Mantido sem import de módulos do app: o proxy roda separado da renderização.
 *
 * O idioma também segue num cabeçalho da requisição (x-site-locale), porque o
 * global-not-found não recebe o parâmetro [lang] de um caminho sem rota.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/pt" || pathname.startsWith("/pt/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  if (pathname === "/en" || pathname.startsWith("/en/")) {
    if (!ONLY_PT.has(firstSegment(pathname.slice(3)))) return NextResponse.next(withLocale(request, "en"));
    const url = request.nextUrl.clone();
    url.pathname = `/en${NO_ROUTE}`;
    return NextResponse.rewrite(url, withLocale(request, "en"));
  }

  const url = request.nextUrl.clone();
  url.pathname = ONLY_EN.has(firstSegment(pathname)) ? `/pt${NO_ROUTE}` : `/pt${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url, withLocale(request, "pt"));
}

export const config = {
  matcher: [
    // Fora: API, internos do Next, arquivos com extensão (public/, robots.txt,
    // sitemap.xml, favicon.ico) e as imagens geradas de metadados.
    "/((?!api|_next/static|_next/image|.*opengraph-image|.*twitter-image|.*\\..*).*)",
  ],
};
