import { NextResponse, type NextRequest } from "next/server";

// Segmentos que só existem num idioma. A página do outro idioma chamaria
// notFound(), e um notFound() sob o layout de [lang] sai do servidor vazio;
// mandando para um caminho sem rota, quem responde é o global-not-found.
// Espelha os nomes das pastas em src/app/[lang].
const ONLY_PT = new Set(["trabalho", "termos", "privacidade"]);
const ONLY_EN = new Set(["work", "terms", "privacy"]);
const NO_ROUTE = "/_sem-rota";

/*
 * Pares de rota e de slug entre os idiomas (espelham src/content/{pt,en}.ts: paths e
 * cases[*].slug). Servem para redirecionar (308) o link "trocado" — o caminho de um
 * idioma sob o prefixo do outro (/en/trabalho/foco-contabilidade, /work/project-map) —
 * para a página equivalente, em vez do 404. Sem import do app: o proxy roda separado.
 */
const SEGMENT_PT_TO_EN: Record<string, string> = { trabalho: "work", termos: "terms", privacidade: "privacy" };
const SEGMENT_EN_TO_PT: Record<string, string> = { work: "trabalho", terms: "termos", privacy: "privacidade" };
const SLUG_PT_TO_EN: Record<string, string> = {
  "foco-contabilidade": "foco-contabilidade",
  "ecossistema-de-ia": "team-ai-ecosystem",
  "mapa-de-projeto": "project-map",
};
const SLUG_EN_TO_PT: Record<string, string> = Object.fromEntries(
  Object.entries(SLUG_PT_TO_EN).map(([pt, en]) => [en, pt]),
);

/**
 * Caminho certo no idioma `to` para um caminho (sem prefixo) que usa segmento ou slug do
 * outro idioma. `null` se já está certo ou se não há equivalente (aí segue o 404).
 */
function crossLocalePath(rest: string, to: "pt" | "en"): string | null {
  const [, seg = "", slug, ...more] = rest.split("/");
  if (more.length) return null;
  const segMap = to === "en" ? SEGMENT_PT_TO_EN : SEGMENT_EN_TO_PT;
  const ownSegs = new Set(Object.values(segMap));
  const fixedSeg = segMap[seg] ?? (ownSegs.has(seg) ? seg : null);
  if (!fixedSeg) return null;
  const isWork = fixedSeg === "work" || fixedSeg === "trabalho";
  if (!isWork) {
    if (slug !== undefined) return null;
    return fixedSeg === seg ? null : `/${fixedSeg}`;
  }
  if (!slug) return null;
  const own = to === "en" ? SLUG_EN_TO_PT : SLUG_PT_TO_EN; // slugs já no idioma certo
  const other = to === "en" ? SLUG_PT_TO_EN : SLUG_EN_TO_PT; // slug do outro idioma → certo
  const fixedSlug = slug in own ? slug : other[slug];
  if (!fixedSlug) return null;
  if (fixedSeg === seg && fixedSlug === slug) return null;
  return `/${fixedSeg}/${fixedSlug}`;
}
/** Último segmento com extensão: "/foo.png", "/a/b.php". */
const LOOKS_LIKE_FILE = /\/[^/]*\.[a-z0-9]{1,8}$/i;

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
 * - Caminho de um idioma com segmento/slug do outro redireciona (308) para o par certo.
 * - `/en` e `/en/*` seguem direto para `src/app/[lang]`.
 * - Qualquer outro caminho é reescrito para `/pt/*` internamente, inclusive as imagens OG
 *   (`/opengraph-image`, `/trabalho/<slug>/opengraph-image`): a URL pública delas também
 *   fica sem o prefixo interno /pt.
 * Mantido sem import de módulos do app: o proxy roda separado da renderização.
 *
 * O idioma também segue num cabeçalho da requisição (x-site-locale), porque o
 * global-not-found não recebe o parâmetro [lang] de um caminho sem rota.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Arquivo que não existe (/wp-login.php, /humans.png…): os que existem ficam fora do
  // matcher. Sem isto, cairia no global-not-found, um HTML de ~420 KB.
  if (LOOKS_LIKE_FILE.test(pathname)) {
    return new NextResponse("404 Not Found\n", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        "X-Robots-Tag": "noindex",
      },
    });
  }

  if (pathname === "/pt" || pathname.startsWith("/pt/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const fixed = crossLocalePath(pathname.slice(3), "en");
    if (fixed) {
      const url = request.nextUrl.clone();
      url.pathname = `/en${fixed}`;
      return NextResponse.redirect(url, 308);
    }
    if (!ONLY_PT.has(firstSegment(pathname.slice(3)))) return NextResponse.next(withLocale(request, "en"));
    const url = request.nextUrl.clone();
    url.pathname = `/en${NO_ROUTE}`;
    return NextResponse.rewrite(url, withLocale(request, "en"));
  }

  const fixed = crossLocalePath(pathname, "pt");
  if (fixed) {
    const url = request.nextUrl.clone();
    url.pathname = fixed;
    return NextResponse.redirect(url, 308);
  }

  const url = request.nextUrl.clone();
  url.pathname = ONLY_EN.has(firstSegment(pathname)) ? `/pt${NO_ROUTE}` : `/pt${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url, withLocale(request, "pt"));
}

export const config = {
  matcher: [
    // Fora: API, internos do Next e da Vercel, as pastas de public/, os arquivos de
    // metadados (ícones, manifest, robots, sitemap) e os .txt da raiz. As imagens OG entram
    // (o PT é reescrito para /pt/…). As do EN e as internas /pt/… seguem sem o proxy.
    // Qualquer outro caminho com extensão entra e recebe o 404 leve acima.
    "/((?!api|_next/static|_next/image|_vercel|\\.well-known/|about/|fx/|hero/|icons/|screenshots/|projects/|work/foco/|en/.*opengraph-image|pt/.*opengraph-image|favicon\\.ico|icon\\.svg|apple-touch-icon|(?:en/)?manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|llms\\.txt|humans\\.txt).*)",
  ],
};
