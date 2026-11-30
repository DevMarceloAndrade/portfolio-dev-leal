/**
 * Consulta ao mapa — porte em TypeScript puro (sem dependências) do query_map.py
 * do Sistema de Mapa de Projeto, para rodar no navegador sobre o index.json saneado.
 *
 * Fidelidade: mesma tokenização (sem acento, minúsculas, camelCase/kebab/snake,
 * singularização PT, radicais, stop terms, aliases), mesmos pesos por campo
 * (kind 8, key 7, symbol 6, path 5, scope 3, methods 3, text 2), mesmos bônus
 * (ponte +12, symbols +18 +6·símbolo +4·texto, route com path +5, cobertura 4·n²),
 * mesma leitura fria filtrada por substring, mesmo desempate (kind, key, path),
 * mesma reserva do melhor fato, mesma diversidade por arquivo, mesmo formato de
 * linha e o mesmo orçamento: tokens = ceil(caracteres / 3,8) + 1 por linha, e o
 * item que não cabe é pulado sem encerrar a lista.
 *
 * Comprimentos e cortes contam code points, como o Python (não unidades UTF-16).
 * A soma dos pesos segue a mesma ordem de campos e de grupos do original, para
 * que os floats saiam iguais bit a bit e o desempate não mude.
 *
 * Sintaxe só "apagável" (sem enum/namespace), para rodar com
 * `node --experimental-strip-types` ou qualquer bundler.
 */

export type MapRecord = {
  kind: string;
  scope: string;
  key: string;
  path: string;
  symbol: string;
  methods: string;
  text: string;
};

export type QueryLine = {
  kind: string;
  key: string;
  path: string;
  symbol: string;
  /** Pontuação arredondada em 1 casa, como `round(score, 1)` no Python. */
  score: number;
  /** O campo `text` do registro (doc, título, paths…). */
  text: string;
  /** A linha exatamente como o query_map.py imprime. */
  line: string;
  /** Custo da linha no orçamento: ceil(chars / 3,8) + 1. */
  tokens: number;
  scope: string;
  methods: string;
  /** Fato curado promovido pela reserva (sobe para o 3º lugar do ranking). */
  reserved?: boolean;
};

export type SkippedLine = {
  kind: string;
  key: string;
  path: string;
  score: number;
  tokens: number;
  /** Tokens que ainda sobravam quando o item foi pulado. */
  left: number;
};

export type QueryResult = {
  lines: QueryLine[];
  usedTokens: number;
  budget: number;
  /** Quantos itens do ranking foram pulados por não caber no orçamento. */
  skipped: number;
  /** Os primeiros itens pulados por orçamento (até 5), para a UI explicar o corte. */
  skippedItems: SkippedLine[];
  /** Registros com pontuação > 0 (o ranking inteiro antes do orçamento). */
  ranked: number;
  /** Termos da consulta depois de stop terms e aliases de frase (para a UI). */
  terms: string[];
};

export type QueryOptions = {
  budgetTokens?: number;
  limit?: number;
};

// ---------------------------------------------------------------------------
// Configuração (common.py do repositório de origem)
// ---------------------------------------------------------------------------

const FIELDS = ["kind", "scope", "key", "path", "symbol", "methods", "text"] as const;
type Field = (typeof FIELDS)[number];

/** Mesma ordem de inserção do dict WEIGHTS do Python (a ordem importa para os floats). */
export const WEIGHTS: ReadonlyArray<readonly [Field, number]> = [
  ["key", 7],
  ["symbol", 6],
  ["path", 5],
  ["kind", 8],
  ["scope", 3],
  ["methods", 3],
  ["text", 2],
];
const BRIDGE_KINDS = new Set(["symbols", "route", "model", "enum", "env", "ipc"]);
export const CHARS_PER_TOKEN = 3.8;
const OUTPUT_TEXT_LIMIT = 110;
const SYMBOLS_SHOWN = 5;

/**
 * ALIASES de common.py (BASE_ALIASES + PROJECT_ALIASES), já sem acento e na mesma
 * ordem. Desvio único e documentado: o nome de uma integração de mensageria saiu dos
 * valores de "whatsapp" e "instancia"; nenhum registro do índice publicado o contém.
 */
export const ALIASES: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["empresa", ["organization", "empresa", "organizacao"]],
  ["empresas", ["organization", "empresas"]],
  ["cliente", ["customer", "cliente", "portal"]],
  ["tomador", ["customer", "tomador"]],
  ["nota", ["nfse", "nota", "notas"]],
  ["notas", ["nfse"]],
  ["usuario", ["user", "staff", "conta"]],
  ["equipe", ["staff", "equipe", "colaboradores"]],
  ["conversa", ["conversation", "conversa", "atendimento"]],
  ["mensagem", ["message", "mensagem"]],
  ["arquivo", ["file", "arquivo", "arquivos"]],
  ["certificado", ["certificate", "certificado"]],
  ["permissao", ["permission", "permissao"]],
  ["tarefa", ["task", "tarefa"]],
  ["folha", ["payroll", "folha"]],
  ["imposto", ["tax", "imposto", "impostos"]],
  ["despesa", ["expense", "despesa"]],
  ["pagamento", ["payment", "pagamento"]],
  ["sessao", ["session", "sessao", "auth"]],
  ["login", ["auth", "entrar", "login", "sessao"]],
  ["entrar", ["login", "auth", "entrar"]],
  ["autenticacao", ["auth", "sessao", "token"]],
  ["notificacao", ["notification", "push", "aviso"]],
  ["tela", ["page", "screen", "tela", "app"]],
  ["pagina", ["page", "pagina", "app"]],
  ["rota", ["route", "page"]],
  ["componente", ["component", "componente"]],
  ["botao", ["button", "botao"]],
  ["formulario", ["form", "formulario"]],
  ["variavel", ["env"]],
  ["ambiente", ["env", "ambiente"]],
  ["dependencia", ["dependency"]],
  ["biblioteca", ["dependency"]],
  ["ia", ["ia", "ai", "assistente"]],
  ["assistente", ["assistente", "agent"]],
  ["emitir", ["emitir", "emissao", "emissor", "emitida"]],
  ["emissao", ["emissao", "emitir", "emissor", "emissoes"]],
  ["emite", ["emitir", "emissao", "emissor"]],
  ["emitida", ["emitir", "emissao"]],
  ["emitiu", ["emitir", "emissao"]],
  ["cancela", ["cancelamento", "cancelar", "cancel"]],
  ["cancelar", ["cancelamento", "cancelar", "cancel"]],
  ["transmite", ["transmissao", "transmitir", "transmit"]],
  ["transmitir", ["transmissao", "transmitir", "transmit"]],
  ["envia", ["enviar", "envio", "send", "sender"]],
  ["enviar", ["enviar", "envio", "send", "sender"]],
  ["configuracao", ["config", "configuracoes", "ajustes"]],
  ["back-end", ["backend", "api"]],
  ["endereco", ["url", "endereco", "address", "host"]],
  ["segundo fator", ["second", "factor", "secondfactor", "2fa", "segundo"]],
  ["2fa", ["second", "factor", "secondfactor", "segundo"]],
  ["exige", ["require", "required", "exige"]],
  ["exigem", ["require", "required", "exige"]],
  ["whatsapp", ["whatsapp"]],
  ["instancia", ["instance", "instancia"]],
  ["qr code", ["qr", "qrcode"]],
  ["comunicado", ["comunicado", "announcement", "communication"]],
  ["guia", ["guia", "das", "darf", "guide", "obrigacao"]],
  ["das", ["das", "simples", "pgdas", "guia"]],
  ["lote", ["lote", "batch"]],
  ["vencendo", ["vence", "vencimento", "validade", "cobertura"]],
  ["vencimento", ["vencimento", "validade", "vence"]],
  ["vencido", ["vencido", "vence", "validade", "vencimento"]],
  ["validade", ["validade", "vencimento", "cobertura"]],
  ["apk", ["apk", "build", "versao"]],
  ["atualizacao", ["atualizacao", "update"]],
];
const ALIAS_MAP: ReadonlyMap<string, readonly string[]> = new Map(ALIASES);

export const STOP_TERMS: ReadonlySet<string> = new Set([
  "a", "algo", "and", "ao", "aos", "aqui", "as", "cada", "com", "como", "da", "das", "de", "do",
  "dos", "e", "em", "esta", "faz", "fica", "guarda", "isso", "js", "md", "na", "nas", "no", "nos",
  "num", "numa", "o", "of", "onde", "os", "ou", "para", "pela", "pelas", "pelo", "pelos", "por",
  "quais", "qual", "quando", "que", "quem", "se", "seu", "sobre", "src", "sua", "tem", "the", "to",
  "toda", "todo", "ts", "tsx", "um", "uma", "usa",
]);

// ---------------------------------------------------------------------------
// Texto (equivalentes de str do Python)
// ---------------------------------------------------------------------------

const WORD = /[0-9A-Za-zÀ-ÿ_]+/g;
const CAMEL = /[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|\d+/g;
const PHRASE = /[\p{L}\p{N}_./{}:[\]@$-]+/gu;
const PHRASE_SIGNAL = /[./{}:_[\]@$-]/;
const STEM_ENDINGS = ["ando", "endo", "indo", "cao", "sao", "coes", "soes", "mento", "ar", "er", "ir", "a", "e", "o"];

const cpLen = (s: string): number => {
  let n = 0;
  // Conta code points (como len() no Python), não unidades UTF-16.
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) i++;
    }
    n++;
  }
  return n;
};
const cpSlice = (s: string, end: number): string => Array.from(s).slice(0, end).join("");
const findAll = (re: RegExp, s: string): string[] => s.match(re) ?? [];

/** unicodedata NFKD + remove marcas combinantes. */
export function stripAccents(text: string): string {
  return text.normalize("NFKD").replace(/\p{Mn}/gu, "");
}

/** Minúsculas e sem acento (`Emissão` → `emissao`). */
export function fold(text: string): string {
  return stripAccents(text).toLowerCase();
}

/** str.isupper(): ao menos um caractere com caixa e nenhum minúsculo. */
function isUpper(s: string): boolean {
  return s.toUpperCase() === s && s.toLowerCase() !== s;
}

const isAlpha = (s: string): boolean => /^\p{L}+$/u.test(s);

/** Compara como o Python compara str (por code point). */
function cmpStr(a: string, b: string): number {
  if (a === b) return 0;
  const A = Array.from(a);
  const B = Array.from(b);
  const n = Math.min(A.length, B.length);
  for (let i = 0; i < n; i++) {
    const x = A[i]!.codePointAt(0)!;
    const y = B[i]!.codePointAt(0)!;
    if (x !== y) return x < y ? -1 : 1;
  }
  return A.length - B.length;
}

/**
 * round(x, 1) do Python. toFixed já arredonda pelo valor binário exato; só difere no
 * empate exato (x = k/4 com k ímpar: 0,25, 0,75…), onde o Python vai para o dígito par.
 */
function pyRound1(x: number): number {
  const q = x * 4;
  if (Number.isInteger(q) && q % 2 !== 0) {
    const f = Math.floor(x * 10);
    return (f % 2 === 0 ? f : f + 1) / 10;
  }
  return Number(x.toFixed(1));
}

// ---------------------------------------------------------------------------
// Tokenização
// ---------------------------------------------------------------------------

const singularCache = new Map<string, readonly string[]>();
function singularForms(term: string): readonly string[] {
  const hit = singularCache.get(term);
  if (hit) return hit;
  const forms = new Set([term]);
  if (cpLen(term) > 4 && term.endsWith("s")) {
    forms.add(term.slice(0, -1));
    if (term.endsWith("oes") || term.endsWith("aes")) forms.add(term.slice(0, -3) + "ao");
    if (term.endsWith("es")) forms.add(term.slice(0, -2));
    if (term.endsWith("ns")) forms.add(term.slice(0, -2) + "m");
    if (term.endsWith("is")) forms.add(term.slice(0, -2) + "l");
  }
  const out = [...forms];
  singularCache.set(term, out);
  return out;
}

const tokenCache = new Map<string, ReadonlySet<string>>();
export function tokenize(value: string): ReadonlySet<string> {
  const v = value || "";
  const hit = tokenCache.get(v);
  if (hit) return hit;
  const tokens = new Set<string>();
  for (const raw of findAll(WORD, stripAccents(v))) {
    tokens.add(raw.toLowerCase());
    for (const piece of raw.split("_")) {
      const parts = findAll(CAMEL, piece);
      if (parts.length > 1 || (parts.length > 0 && parts[0] !== piece)) {
        for (const p of parts) tokens.add(fold(p));
      } else if (piece) {
        tokens.add(fold(piece));
      }
    }
  }
  const out = new Set<string>();
  for (const t of tokens) if (t) for (const f of singularForms(t)) out.add(f);
  if (tokenCache.size > 50000) tokenCache.clear();
  tokenCache.set(v, out);
  return out;
}

function stemsOf(term: string): string[] {
  const out = new Set<string>();
  const n = cpLen(term);
  if (n < 5 || !isAlpha(term)) return [];
  for (const end of STEM_ENDINGS) {
    if (term.endsWith(end) && n - end.length >= 5) out.add(term.slice(0, -end.length));
  }
  return [...out];
}

/** Um termo da consulta com suas variantes (plural, alias) e radicais. */
type Group = {
  variants: ReadonlySet<string>;
  primary: ReadonlySet<string>;
  stems: readonly string[];
  label: string;
};

function makeGroup(variants: Set<string>, stems: string[] = [], primary?: Set<string>, label = ""): Group {
  return {
    variants,
    primary: primary ?? new Set(variants),
    stems: [...new Set(stems)].sort(),
    label,
  };
}

function intersects(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  const [small, big] = a.size <= b.size ? [a, b] : [b, a];
  for (const x of small) if (big.has(x)) return true;
  return false;
}

/** 1.0 se casa o próprio termo; 0.8 por alias; 0.5 só pelo radical; 0 se não casa. */
function strength(g: Group, tokens: ReadonlySet<string>): number {
  if (intersects(g.primary, tokens)) return 1.0;
  if (intersects(g.variants, tokens)) return 0.8;
  if (g.stems.length) {
    for (const t of tokens) for (const s of g.stems) if (t.startsWith(s)) return 0.5;
  }
  return 0.0;
}

function queryGroups(query: string): Group[] {
  const groups: Group[] = [];
  const seen = new Set<string>();
  const foldedQuery =
    " " + fold(query).replace(/[^\p{L}\p{N}_\s-]/gu, " ").replace(/\s+/gu, " ") + " ";
  const consumed = new Set<string>();
  for (const [key, values] of ALIASES) {
    if ((key.includes(" ") || key.includes("-")) && foldedQuery.replaceAll(",", " ").includes(` ${key} `)) {
      const variants = new Set<string>();
      const words = key.split(/[ -]/);
      for (const v of [...values, key.replaceAll(" ", "").replaceAll("-", ""), ...words]) {
        for (const f of singularForms(v)) variants.add(f);
      }
      groups.push(makeGroup(variants, [], undefined, key));
      for (const w of words) consumed.add(w);
    }
  }
  for (const raw of findAll(WORD, stripAccents(query))) {
    const term = raw.toLowerCase();
    // Palavra vazia em maiúsculas é sigla do domínio: "DAS" é a guia do Simples.
    if (STOP_TERMS.has(term) && !(isUpper(raw) && cpLen(raw) >= 2)) continue;
    if (cpLen(term) < 2 || seen.has(term) || consumed.has(term)) continue;
    seen.add(term);
    const variants = new Set(singularForms(term));
    const primary = new Set(variants);
    const stems = stemsOf(term);
    for (const parts of [findAll(CAMEL, raw), raw.split("_")]) {
      if (parts.length > 1) {
        for (const p of parts) {
          if (cpLen(p) > 2) {
            variants.add(fold(p));
            primary.add(fold(p));
          }
        }
      }
    }
    for (const v of [...variants]) {
      for (const alias of ALIAS_MAP.get(v) ?? []) for (const f of singularForms(alias)) variants.add(f);
    }
    groups.push(makeGroup(variants, stems, primary, term));
  }
  return groups;
}

function queryPhrases(query: string): string[] {
  const out = new Set<string>();
  for (const p of findAll(PHRASE, query)) {
    if (cpLen(p) >= 3 && PHRASE_SIGNAL.test(p)) out.add(fold(p).replace(/^[.:]+|[.:]+$/g, ""));
  }
  return [...out].sort(cmpStr);
}

// ---------------------------------------------------------------------------
// Candidatos e pontuação
// ---------------------------------------------------------------------------

/** Leitura fria seletiva do original: só entra o registro cuja linha contém algum termo. */
function coldCandidates(index: readonly MapRecord[], groups: readonly Group[]): MapRecord[] {
  const superset = new Set<string>();
  for (const g of groups) {
    for (const v of g.variants) {
      const n = cpLen(v);
      if (n >= 2) {
        superset.add(n > 4 ? cpSlice(v, Math.max(4, n - 3)) : v);
        if (n > 2 && (v.endsWith("m") || v.endsWith("l"))) superset.add(v.slice(0, -1));
      }
    }
    for (const s of g.stems) superset.add(s);
  }
  const subs = [...superset];
  const out: MapRecord[] = [];
  for (const rec of index) {
    const folded = fold(FIELDS.map((f) => rec[f]).join("\t"));
    if (subs.some((v) => folded.includes(v))) out.push(rec);
  }
  return out;
}

function score(rec: MapRecord, groups: readonly Group[], phrases: readonly string[], whole: string): number {
  let s = 0;
  const matchedIn: Partial<Record<Field, number>> = {};
  for (const [name, weight] of WEIGHTS) {
    const value = rec[name];
    if (!value || (name === "symbol" && rec.kind === "fact")) continue;
    const folded = fold(value);
    if (whole && cpLen(whole) >= 3 && folded.includes(whole)) s += weight * 4;
    for (const p of phrases) if (folded.includes(p)) s += weight * 3;
    const tokens = tokenize(value);
    let hits = 0;
    for (const g of groups) hits += strength(g, tokens);
    matchedIn[name] = hits;
    s += weight * hits;
  }
  if (s === 0) return 0;
  if (BRIDGE_KINDS.has(rec.kind) && rec.kind !== "symbols") {
    if (matchedIn.key || matchedIn.symbol) s += 12;
  }
  if (rec.kind === "symbols") {
    const nSym = matchedIn.symbol ?? 0;
    const nText = matchedIn.text ?? 0;
    // O text dos símbolos traz a frase de documentação inteira: pesa menos que o nome.
    if (nSym || nText) s += 18 + 6 * nSym + 4 * nText;
  }
  if (rec.kind === "route" && matchedIn.path) s += 5;
  // Cobertura: casar mais termos distintos vale mais que repetir o mesmo termo.
  const all = new Set<string>();
  for (const [name] of WEIGHTS) for (const t of tokenize(rec[name])) all.add(t);
  let covered = 0;
  for (const g of groups) if (strength(g, all) > 0) covered += 1;
  if (groups.length > 1) s += 4 * covered * covered;
  return s;
}

type Ranked = { score: number; rec: MapRecord };

export function rank(index: readonly MapRecord[], query: string): Ranked[] {
  const groups = queryGroups(query);
  const phrases = queryPhrases(query);
  const whole = fold(query).trim();
  if (!groups.length && !phrases.length) return [];
  const filter = groups.length
    ? groups
    : [makeGroup(new Set(phrases))]; // como `[frozenset(phrases)]` no original
  const out: Ranked[] = [];
  for (const rec of coldCandidates(index, filter)) {
    const sc = score(rec, groups, phrases, whole);
    if (sc > 0) out.push({ score: sc, rec });
  }
  // Array.prototype.sort é estável (ES2019), como o sort do Python.
  out.sort(
    (a, b) =>
      b.score - a.score || cmpStr(a.rec.kind, b.rec.kind) || cmpStr(a.rec.key, b.rec.key) || cmpStr(a.rec.path, b.rec.path),
  );
  return out;
}

// ---------------------------------------------------------------------------
// Saída
// ---------------------------------------------------------------------------

function short(text: string, limit = OUTPUT_TEXT_LIMIT): string {
  return cpLen(text) <= limit ? text : cpSlice(text, limit - 1) + "…";
}

function symbolsFor(rec: MapRecord, groups: readonly Group[]): string {
  const symbols = rec.symbol.split(",").filter(Boolean);
  if (symbols.length <= SYMBOLS_SHOWN) return symbols.join(",");
  const st = new Map<string, number>();
  for (const sym of symbols) {
    const toks = tokenize(sym);
    let v = 0;
    for (const g of groups) v += strength(g, toks);
    st.set(sym, v);
  }
  const hit = symbols.filter((x) => st.get(x)! > 0).sort((a, b) => st.get(b)! - st.get(a)!);
  const rest = symbols.filter((x) => st.get(x) === 0);
  const shown = [...hit, ...rest].slice(0, SYMBOLS_SHOWN);
  return shown.join(",") + `,+${symbols.length - shown.length}`;
}

export function formatRecord(rec: MapRecord, groups: readonly Group[] = []): string {
  const kind = rec.kind;
  if (kind === "fact" || kind === "section") return `${kind} ${short(rec.key, 380)}`;
  let head = kind;
  if (rec.methods) head += ` ${rec.methods}`;
  head += ` ${rec.key}`;
  const target = rec.path;
  const symbol = rec.symbol ? symbolsFor(rec, groups) : "";
  if (target && target !== rec.key) {
    head += ` -> ${target}`;
    if (symbol) head += `::${symbol}`;
  } else if (symbol) {
    head += ` :: ${symbol}`;
  }
  const text = rec.text;
  if (text && text !== rec.key && text !== rec.symbol) head += ` | ${short(text)}`;
  return head;
}

export function estimateTokens(text: string): number {
  return Math.ceil(cpLen(text) / CHARS_PER_TOKEN);
}

/** Os melhores registros que cabem no orçamento. Um item grande é pulado, não para a lista. */
export function query(index: readonly MapRecord[], text: string, opts: QueryOptions = {}): QueryResult {
  const budget = opts.budgetTokens ?? 350;
  const limit = opts.limit ?? 10;
  const groups = queryGroups(text);
  const ranked = rank(index, text);
  // Reserva: o melhor fato curado relevante entra entre os três primeiros.
  const first = ranked[0];
  let reservedRec: MapRecord | null = null;
  if (first) {
    const top = first.score;
    const bestFact = ranked.findIndex((r) => r.rec.kind === "fact");
    const fact = ranked[bestFact];
    if (fact && bestFact > 2 && fact.score >= 0.35 * top) {
      ranked.splice(bestFact, 1);
      ranked.splice(2, 0, fact);
      reservedRec = fact.rec;
    }
  }
  const lines: QueryLine[] = [];
  const skippedItems: SkippedLine[] = [];
  let skipped = 0;
  let used = 0;
  const perPath = new Map<string, number>();
  const seenItems = new Set<string>();
  for (const { score: sc, rec } of ranked) {
    // Pedaços do mesmo item do MAP.md carregam a mesma cauda de literais: um basta.
    if (rec.kind === "fact" && rec.symbol.startsWith("item-")) {
      if (seenItems.has(rec.symbol)) continue;
      seenItems.add(rec.symbol);
    }
    // Diversidade: até 2 registros por arquivo (o de símbolos sempre pode entrar) e até 3 fatos.
    const cap = rec.kind === "fact" || rec.kind === "section" ? 3 : 2;
    if (rec.kind !== "symbols" && (perPath.get(rec.path) ?? 0) >= cap) continue;
    const line = formatRecord(rec, groups);
    const cost = estimateTokens(line) + 1;
    if (used + cost > budget) {
      skipped += 1;
      if (skippedItems.length < 5) {
        skippedItems.push({ kind: rec.kind, key: rec.key, path: rec.path, score: pyRound1(sc), tokens: cost, left: budget - used });
      }
      continue;
    }
    used += cost;
    perPath.set(rec.path, (perPath.get(rec.path) ?? 0) + 1);
    lines.push({
      kind: rec.kind,
      key: rec.key,
      path: rec.path,
      symbol: rec.symbol,
      score: pyRound1(sc),
      text: rec.text,
      line,
      tokens: cost,
      scope: rec.scope,
      methods: rec.methods,
      ...(rec === reservedRec ? { reserved: true } : {}),
    });
    if (lines.length >= limit) break;
  }
  return {
    lines,
    usedTokens: used,
    budget,
    skipped,
    skippedItems,
    ranked: ranked.length,
    terms: groups.map((g) => g.label),
  };
}
