/**
 * Recebe relatórios de violação da CSP (Reporting API: `report-to csp`, e o formato antigo
 * `report-uri`) e os registra no log da função, onde dá para ver uma tag nova do GTM ou um
 * script de fora sendo barrado em produção. Não guarda nada nem responde conteúdo.
 */
const MAX_BYTES = 16 * 1024;

type Report = Record<string, unknown>;

function pick(r: Report) {
  const body = (r.body ?? r["csp-report"] ?? r) as Report;
  return {
    directive: body.effectiveDirective ?? body["effective-directive"] ?? body.violatedDirective ?? body["violated-directive"],
    blocked: body.blockedURL ?? body["blocked-uri"],
    page: body.documentURL ?? body["document-uri"],
    source: body.sourceFile ?? body["source-file"],
    line: body.lineNumber ?? body["line-number"],
  };
}

export async function POST(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (!/application\/(reports\+json|csp-report|json)/.test(type)) return new Response(null, { status: 415 });
  const text = await request.text();
  if (text.length > MAX_BYTES) return new Response(null, { status: 413 });
  try {
    const data = JSON.parse(text) as Report | Report[];
    for (const r of (Array.isArray(data) ? data : [data]).slice(0, 20)) {
      console.warn("[csp]", JSON.stringify(pick(r)));
    }
  } catch {
    return new Response(null, { status: 400 });
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
