/**
 * Clique num nó do grafo → consulta no terminal. Puro (sem React), para o teste
 * `scripts/check-graph-click.mjs` percorrer o índice inteiro.
 */
import type { MapRecord, QueryLine, QueryResult } from "./query";

/** Segmentos que não dizem nada sozinhos: dinâmicos, grupos, índice, layout. */
const GENERIC_TERM = /^(\[.*\]|\(.*\)|\+.*|_.*|id|index|page|layout|default|src|app|lib)$/i;

/** Último segmento com sentido de um caminho ("/resumos-do-mes/[id]" → "resumos-do-mes"). */
function pathTerm(p: string): string {
  const segs = p
    .split("/")
    .map((s) => s.replace(/\.(tsx?|jsx?|md|json)$/i, "").trim())
    .filter((s) => s && !GENERIC_TERM.test(s));
  return segs.pop() ?? "";
}

/** Último grupo de rota com nome ("src/app/(painel)/_layout.tsx" → "painel"). */
function groupTerm(p: string): string {
  const groups = p.match(/\(([\w-]+)\)/g);
  return groups ? groups[groups.length - 1].slice(1, -1) : "";
}

/**
 * Texto curto para a consulta do clique: o eco no terminal cabe numa linha e o termo
 * tem de puxar vizinhos de verdade. Rota usa o último segmento estático; fato com
 * etiqueta em caixa alta ("PAGE | /empresa/[id]/demonstracoes/[ano] | …") usa o campo
 * seguinte; fato em frase usa o trecho antes do "—". Sobrou um termo genérico? Vale o
 * caminho do arquivo e, na raiz ("/"), o grupo de rota. O nó vai junto como `pin`
 * (ver `pinResult`), que o garante no topo mesmo quando o ranking não o alcança.
 */
export function clickQuery(n: { key: string; path: string }): string {
  const fields = n.key.split(" | ").map((f) => f.trim()).filter(Boolean);
  let head = fields[0] ?? n.key;
  if (/^[A-Z_]+$/.test(head) && fields.length > 1) head = fields[1];
  head = head.split(" — ")[0].split(" … ")[0].trim();
  // "Demonstrações contábeis (app da equipe…)": o parêntese vira ruído quando cortado.
  if (head.length > 32) head = head.replace(/\s*\(.*$/, "") || head;
  let term = head.includes("/") ? pathTerm(head) : head;
  // Frase longa de fato: o arquivo que ela cita puxa vizinhos melhor que as primeiras palavras.
  if (term.length > 32) {
    const file = n.key.match(/src\/[\w\-/()[\].]+\.[a-z]+/)?.[0];
    if (file) term = pathTerm(file) || term;
  }
  if (!term || GENERIC_TERM.test(term) || !/[\p{L}\p{N}]/u.test(term))
    term = pathTerm(n.path) || groupTerm(n.path) || head;
  if (term.length <= 32) return term;
  let out = "";
  for (const w of term.split(/\s+/)) {
    if ((out + " " + w).trim().length > 32) break;
    out = (out + " " + w).trim();
  }
  return out || term.slice(0, 32);
}

type QueryMod = {
  query: (index: readonly MapRecord[], text: string, opts?: { budgetTokens?: number }) => QueryResult;
  formatRecord: (rec: MapRecord) => string;
  estimateTokens: (text: string) => number;
};

const idOf = (r: { kind: string; path: string; key: string }) => `${r.kind}:${r.path}:${r.key}`;

/**
 * Resultado da consulta com o nó clicado (`pin`) na posição 0. Se o texto curto não o
 * alcança, tenta pela chave inteira; se nem assim, monta a linha direto do registro
 * (pontuação 0): o clique nunca termina em "nenhum registro casou".
 */
export function pinResult(
  index: readonly MapRecord[],
  mod: QueryMod,
  q: string,
  pin?: string,
  budgetTokens = 350,
): { result: QueryResult; pinned: number } {
  let raw = mod.query(index, q, { budgetTokens });
  if (!pin) return { result: raw, pinned: -1 };
  let at = raw.lines.findIndex((l) => idOf(l) === pin);
  const rec = at < 0 ? index.find((r) => idOf(r) === pin) : undefined;
  if (rec) {
    const alt = mod.query(index, rec.key, { budgetTokens });
    const altAt = alt.lines.findIndex((l) => idOf(l) === pin);
    if (altAt >= 0) {
      raw = { ...alt, terms: raw.terms };
      at = altAt;
    }
  }
  if (at < 0 && rec) {
    const line = mod.formatRecord(rec);
    const tokens = mod.estimateTokens(line) + 1;
    const own: QueryLine = {
      kind: rec.kind,
      key: rec.key,
      path: rec.path,
      symbol: rec.symbol,
      score: 0,
      text: rec.text,
      line,
      tokens,
      scope: rec.scope,
      methods: rec.methods,
    };
    // Cabe no orçamento: tira do fim o que for preciso.
    const rest = [...raw.lines];
    let used = raw.usedTokens + tokens;
    while (rest.length && used > raw.budget) used -= rest.pop()!.tokens;
    return { result: { ...raw, lines: [own, ...rest], usedTokens: used, ranked: Math.max(raw.ranked, 1) }, pinned: 0 };
  }
  if (at < 0) return { result: raw, pinned: -1 };
  const lines = at > 0 ? [raw.lines[at], ...raw.lines.slice(0, at), ...raw.lines.slice(at + 1)] : raw.lines;
  return { result: { ...raw, lines }, pinned: 0 };
}
