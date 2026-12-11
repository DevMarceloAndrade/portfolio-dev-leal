"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { highlightNodes, clearHighlight, isHeroVisualVisible, nodeId, onHeroVisualVisibility } from "@/lib/graph-bus";
import type { MapRecord, QueryResult } from "@/lib/map/query";
import { complete, fill, plainText, run, type Line, type Seg, type Tone } from "./engine";
import type { TerminalData } from "./terminal-data";
import { useTerminal } from "./terminal-provider";
import { useReducedMotion } from "./use-reduced-motion";
import styles from "./terminal.module.css";
import { Arrow } from "@/components/icons";
import { factParts } from "@/lib/map/fact-title";
import { pinResult } from "@/lib/map/click-query";

/* ------------------------------------------------------------------ índice */

let indexPromise: Promise<MapRecord[]> | null = null;
function loadIndex(): Promise<MapRecord[]> {
  indexPromise ??= import("@/content/map/index.json")
    .then((m) => (m.default ?? m) as unknown as MapRecord[])
    .catch((err: unknown) => {
      indexPromise = null;
      throw err;
    });
  return indexPromise;
}

let queryModule: Promise<typeof import("@/lib/map/query")> | null = null;
function loadQuery() {
  queryModule ??= import("@/lib/map/query");
  return queryModule;
}

/* ------------------------------------------------------------------ tipos */

type QueryState =
  | { status: "loading"; q: string }
  | { status: "error"; q: string }
  | {
      status: "done";
      q: string;
      result: QueryResult;
      ids: string[];
      weights: number[];
      labels: string[];
      graph: boolean;
      /** Índice da linha do nó clicado no grafo (fixada no topo), ou -1. */
      pinned?: number;
    };

type Entry = {
  id: number;
  cmd?: string;
  lines: Line[];
  query?: QueryState;
  /** Já nasce completo (banner, help inicial): sem digitação. */
  static?: boolean;
};

const HISTORY_KEY = "terminal-history";

const TONE: Record<Tone, string> = {
  text: "text-text",
  dim: "text-text-3",
  muted: "text-text-2",
  lime: "text-lime",
  cyan: "text-cyan",
  violet: "text-violet-text",
  magenta: "text-magenta",
  error: "text-magenta",
  head: "font-bold text-text",
};

const KIND_COLOR: Record<string, string> = {
  symbols: "var(--cyan)",
  fact: "var(--lime)",
  route: "var(--violet-text)",
  domain: "var(--magenta)",
  dependency: "#ffb547",
  doc: "var(--text-2)",
  script: "#5cf2b0",
  section: "var(--violet-text)",
  env: "var(--magenta)",
};

let entrySeq = 0;
const nextId = () => ++entrySeq;

/** Posição no ranking de pontos: o nó clicado (no topo, marcado com ◆) não conta. */
/**
 * Chave do nó clicado na linha "você clicou": sem o prefixo de tipo dos fatos ("PAGE |") e,
 * num caminho longo, só com o último segmento ("…/documentos"): o fim, que identifica o nó,
 * nunca some (o caminho inteiro está na linha de baixo e na etiqueta do grafo).
 */
function pinKey(key: string): string {
  const parts = key.split(" | ");
  const head = parts.length > 1 && /^[A-Z_]+$/.test(parts[0]) ? parts.slice(1) : parts;
  const k = head.join(" | ");
  const path = head[0];
  if (k.length <= 30 || path.includes(" ")) return k;
  const seg = path.split("/").filter(Boolean);
  if (seg.length < 3 || path.length <= 22) return k;
  // Só o último segmento: a coluna ao lado do selo tem ~16 caracteres na gaveta estreita.
  return [`…/${seg.at(-1)}`, ...head.slice(1)].join(" | ");
}

const rankNum = (i: number, pinned: number) => (pinned >= 0 && i > pinned ? i : i + 1);
const rankMark = (i: number, pinned: number) => (i === pinned ? "◆" : `#${rankNum(i, pinned)}`);
/** Ponteiro grosso (toque): o teclado virtual só sobe quando a pessoa toca no prompt. */
const coarse = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

function readHistory(): string[] {
  try {
    const raw = sessionStorage.getItem(HISTORY_KEY);
    const v: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(-50) : [];
  } catch {
    return [];
  }
}
/** Histórico único do módulo: o terminal inline e o overlay leem e gravam a mesma lista. */
let sharedHistory: string[] | null = null;
function getHistory(): string[] {
  sharedHistory ??= readHistory();
  return sharedHistory;
}

function writeHistory(list: string[]) {
  try {
    sessionStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(-50)));
  } catch {
    /* sem storage: histórico só em memória */
  }
}

function normalizePath(pathname: string): string {
  const p = pathname.replace(/^\/pt(?=\/|$)/, "").replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

function initialEntries(data: TerminalData, inline: boolean): Entry[] {
  const s = data.strings;
  const banner: Line[] = [
    [
      { t: "▍", tone: "lime" },
      { t: " marcelo", tone: "lime" },
      { t: "@", tone: "dim" },
      { t: "leal", tone: "cyan" },
      { t: "  ·  ", tone: "dim" },
      { t: data.profile.role, tone: "violet" },
    ],
    ...s.banner.map((b) => [{ t: b, tone: "muted" as Tone }]),
  ];
  if (inline) {
    // Inline (seção Consulta): a primeira consulta já nasce respondida, sem digitação.
    // O ranking é calculado quando a caixa chega perto da vista (não pesa no carregamento).
    const q = data.query.initial;
    return [
      // Só a linha de identidade: a dica "digite help" já está acima da caixa; o espaço fica para o ranking.
      { id: nextId(), lines: banner.slice(0, 1), static: true },
      { id: nextId(), cmd: `${data.strings.aliases.query[0]} ${q}`, lines: [], query: { status: "loading", q }, static: true },
    ];
  }
  const help = run(data, "help", { pathname: "/", history: [], overlay: false });
  return [
    { id: nextId(), lines: banner, static: true },
    { id: nextId(), cmd: "help", lines: help.lines, static: true },
  ];
}

/* -------------------------------------------------------------- digitação */

function countChars(lines: Line[]): number {
  let n = 0;
  for (const l of lines) for (const s of l) n += s.t.length;
  return n + lines.length;
}

/**
 * Revela `total` caracteres por tempo (não por quadro), para terminar em
 * ~0,15–0,6 s mesmo com o grafo WebGL ocupando a thread. Com animate=false
 * devolve tudo.
 */
function useReveal(total: number, animate: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!animate) return;
    let raf = 0;
    const t0 = performance.now();
    const duration = Math.min(600, 150 + total * 1.2);
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(Math.ceil(total * p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [total, animate]);
  return animate ? n : total;
}

type SegHandlers = {
  onCmd: (cmd: string) => void;
  onHref: (href: string, e: ReactMouseEvent) => void;
};

function SegView({ seg, text, h }: { seg: Seg; text: string; h: SegHandlers }) {
  const part = seg.part === "pad" ? styles.helpPad : seg.part === "desc" ? styles.helpDesc : "";
  const cls = `${TONE[seg.tone ?? "text"]} ${part}`;
  if (seg.cmd) {
    const cmd = seg.cmd;
    return (
      <button type="button" className={`${cls} ${styles.cmdLink} text-left [text-indent:0]`} onClick={() => h.onCmd(cmd)}>
        {text}
      </button>
    );
  }
  if (seg.href) {
    const href = seg.href;
    return seg.external ? (
      <a className={`${cls} ${styles.cmdLink}`} href={href} target="_blank" rel="noopener noreferrer">
        {text}
      </a>
    ) : (
      <a className={`${cls} ${styles.cmdLink}`} href={href} onClick={(e) => h.onHref(href, e)}>
        {text}
      </a>
    );
  }
  return <span className={cls}>{text}</span>;
}

function TypedLines({ lines, animate, h }: { lines: Line[]; animate: boolean; h: SegHandlers }) {
  const total = countChars(lines);
  const shown = useReveal(total, animate);
  let budget = shown;
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (budget <= 0) break;
    const line = lines[i] ?? [];
    const isHelp = line.some((sg) => sg.part === "desc");
    // Recuo de espaços no começo vira padding (as linhas quebradas ficam recuadas
    // também); com `hang`, a continuação alinha depois do rótulo.
    const first = line[0];
    const lead = !isHelp && line.length > 1 && first && !first.tone && !first.cmd && !first.href && /^ +$/.test(first.t) ? first.t.length : 0;
    const hangAt = line.findIndex((sg) => sg.hang);
    let hang = 0;
    if (hangAt >= 0) for (let k = lead ? 1 : 0; k <= hangAt; k++) hang += line[k]?.t.length ?? 0;
    const segs = [];
    for (let j = 0; j < line.length; j++) {
      const seg = line[j];
      if (!seg || budget <= 0) break;
      const text = seg.t.slice(0, budget);
      budget -= seg.t.length;
      if (j === 0 && lead) continue;
      segs.push(<SegView key={j} seg={seg} text={text} h={h} />);
    }
    budget -= 1;
    // help: recuo pendurado até a coluna da descrição (o CSS o desliga no celular).
    const descAt = isHelp ? line.findIndex((sg) => sg.part === "desc") : -1;
    let helpHang = 0;
    for (let k = 0; k < descAt; k++) helpHang += line[k]?.t.length ?? 0;
    const style = isHelp
      ? ({ "--hang": helpHang } as CSSProperties)
      : lead || hang
        ? { paddingLeft: `${lead + hang}ch`, textIndent: hang ? `-${hang}ch` : undefined }
        : undefined;
    out.push(
      <div key={i} style={style} className={`min-h-[1.5em] whitespace-pre-wrap break-words ${isHelp ? styles.helpRow : ""}`}>
        {segs}
      </div>,
    );
  }
  return <>{out}</>;
}

/* ---------------------------------------------------------------- consulta */

function useCountUp(target: number, animate: boolean, ms = 1000): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!animate) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - p, 4))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, animate, ms]);
  return animate ? v : target;
}

function QueryView({
  state,
  data,
  animate,
  h,
  onGraph,
}: {
  state: QueryState;
  data: TerminalData;
  animate: boolean;
  h: SegHandlers;
  onGraph: () => void;
}) {
  const s = data.strings;
  const done = state.status === "done" ? state : null;
  const used = useCountUp(done?.result.usedTokens ?? 0, animate && !!done);

  if (state.status === "loading")
    return (
      <div className="text-text-2">
        <span className={`${styles.spinner} mr-2 text-cyan`} aria-hidden="true" />
        {s.queryLoading}
      </div>
    );
  if (state.status === "error") return <div className="text-magenta">{s.queryError}</div>;
  if (!done) return null;

  const r = done.result;
  if (r.lines.length === 0)
    return (
      <div>
        <div className="text-text-2">{fill(s.queryEmpty, { q: done.q })}</div>
        <div className="mt-1">
          <span className="text-text-3">{s.querySuggestions} </span>
          {data.query.suggestions.map((q) => (
            <span key={q}>
              <SegView seg={{ t: q, tone: "lime", cmd: `${s.aliases.query[0]} ${q}` }} text={q} h={h} />{" "}
            </span>
          ))}
        </div>
      </div>
    );

  const max = Math.max(...r.lines.map((l) => l.score), 1);
  const pct = Math.min(1, r.usedTokens / r.budget);
  const restore = () => highlightNodes(done.ids, { weights: done.weights, labels: done.labels, source: "terminal" });

  return (
    <div className="space-y-2">
      <div className="text-text-3">
        {fill(s.queryHeader, {
          ranked: r.ranked,
          q: done.q,
          // Muitos termos empurravam o ranking para fora da vista: os 3 primeiros e a contagem.
          terms: r.terms.length > 4 ? `${r.terms.slice(0, 3).join(", ")}, +${r.terms.length - 3}` : r.terms.join(", ") || "—",
        })}
        {/* A ligação terminal → grafo já no cabeçalho: a linha do fim pode ficar sob a pílula. */}
        {done.graph && done.ids.length > 0 ? (
          <span className="text-lime">
            {" · "}
            <span aria-hidden="true">◉ </span>
            {fill(s.queryHeaderLit, { count: done.ids.length })}
          </span>
        ) : null}
        {/* O orçamento também no cabeçalho, que sempre fica à vista: a barra do fim pode
            cair abaixo da dobra da caixa (ranking longo, gaveta estreita). */}
        <span className="tabular">
          {" · "}
          <span className="text-lime">{used}</span>/{r.budget} tok
        </span>
      </div>
      <div role="table" aria-label={done.q} className="-mx-1.5">
        <div role="row" className={`${styles.qgrid} label-mono grid grid-cols-[1.5rem_4.5rem_1fr_2.5rem] gap-x-2 px-1.5 pb-1 sm:grid-cols-[1.5rem_5.5rem_1fr_3rem_2.5rem]`}>
          <span role="columnheader">{s.queryColumns.rank}</span>
          <span role="columnheader">{s.queryColumns.kind}</span>
          <span role="columnheader">{s.queryColumns.key}</span>
          <span role="columnheader" className="hidden text-right sm:block">
            {s.queryColumns.score}
          </span>
          <span role="columnheader" className={`${styles.tokCell} text-right`}>
            {s.queryColumns.tokens}
          </span>
        </div>
        {r.lines.map((l, i) => {
          const color = KIND_COLOR[l.kind] ?? "var(--cyan)";
          const pinned = i === done.pinned;
          // Fato: título humano na linha da chave (corte no fim) e o resto na linha cinza.
          const fact = l.kind === "fact" ? factParts(l.key) : null;
          const keyText = fact ? fact.title : pinned ? pinKey(l.key) : l.key;
          const subText = fact?.sub ? `${fact.sub} · ${l.path}` : l.path;
          return (
            <div
              role="row"
              key={`${l.kind}:${l.path}:${l.key}`}
              className={`${styles.row} ${styles.qgrid} grid grid-cols-[1.5rem_4.5rem_1fr_2.5rem] items-start gap-x-2 px-1.5 py-1 sm:grid-cols-[1.5rem_5.5rem_1fr_3rem_2.5rem]`}
              style={{ "--i": i, "--kind": color, "--pct": l.score / max } as CSSProperties}
              onMouseEnter={() =>
                highlightNodes(done.ids, {
                  weights: done.weights.map((w, j) => (j === i ? 1 : w * 0.25)),
                  labels: done.labels,
                  source: "terminal",
                })
              }
              onMouseLeave={restore}
            >
              <span role="cell" className={`tabular ${i === done.pinned ? "text-lime" : "text-text-3"}`}>
                {/* O selo "você clicou" ao lado da chave já diz o que é o ◆ para o leitor de tela. */}
                {i === done.pinned ? <span aria-hidden="true">◆</span> : rankNum(i, done.pinned ?? -1)}
              </span>
              <span role="cell" className="truncate" style={{ color }}>
                {l.kind}
              </span>
              <span role="cell" className="min-w-0">
                {/* "você clicou" numa linha própria, acima da chave: na gaveta estreita (1024) o
                    selo ao lado espremia a chave a ~16 caracteres. */}
                {pinned ? (
                  <span className={`${styles.pinned} mb-0.5 inline-block`}>
                    <span aria-hidden="true">◉ </span>
                    {s.queryPinned}
                  </span>
                ) : null}
                {/* A chave do clicado identifica o nó: quebra em até 2 linhas em vez de perder o
                    fim; as demais, uma linha com corte no fim. */}
                <span className={`block min-w-0 text-text ${pinned ? "line-clamp-2 break-words" : "truncate"}`}>
                  {keyText}
                  {l.reserved ? <span className="ml-2 text-lime">↑ {s.queryReserved}</span> : null}
                </span>
                {/* Gaveta estreita: o caminho corta pelo começo ("…/demonstracoes-contabeis.ts"). */}
                <span className={`${styles.pathTail} block truncate text-text-3`} title={subText}>
                  <span dir="ltr">{subText}</span>
                </span>
                <span className={`${styles.scoreTrack} mt-1 block`} aria-hidden="true">
                  <span className={`${styles.scoreFill} block`} />
                </span>
              </span>
              <span role="cell" className="tabular hidden text-right text-text-2 sm:block">
                {/* Clicado sem casamento no ranking: a linha vem do registro, sem pontuação. */}
                {pinned && l.score === 0 ? "—" : l.score}
              </span>
              <span role="cell" className={`${styles.tokCell} tabular text-right text-text-2`}>
                {l.tokens}
              </span>
            </div>
          );
        })}
      </div>

      <div className="pt-1">
        <div className="mb-1 flex items-baseline justify-between gap-3">
          <span className="label-mono">{s.queryBudget}</span>
          <span className="tabular">
            <span className="text-lime">{used}</span>
            <span className="text-text-3"> / {r.budget} tokens</span>
          </span>
        </div>
        <div
          className={styles.budget}
          role="meter"
          aria-valuemin={0}
          aria-valuemax={r.budget}
          aria-valuenow={r.usedTokens}
          aria-label={`${s.queryBudget}: ${r.usedTokens} / ${r.budget} tokens`}
          style={{ "--pct": pct } as CSSProperties}
        >
          <span className={styles.budgetFill} />
        </div>
      </div>

      {r.skipped > 0 ? (
        <div className="text-text-3">
          {r.skipped === 1 ? s.querySkipped.one : fill(s.querySkipped.other, { count: r.skipped })}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {done.graph ? (
          <span className="text-lime">
            <span aria-hidden="true">◉ </span>
            {fill(s.queryGraphLit, { count: done.ids.length })}
          </span>
        ) : (
          <>
            <span className="text-text-3">{s.queryGraphOff}</span>
            <button
              type="button"
              className={`${styles.cmdLink} text-cyan`}
              onClick={() => {
                restore();
                onGraph();
              }}
            >
              <Arrow className="mr-1 inline-block align-[-0.15em]" size={12} />
              {s.queryGraphGo}
            </button>
          </>
        )}
      </div>
      <div className="text-text-3">{s.querySource}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ prompt */

function Prompt({ compact }: { compact?: boolean }) {
  return (
    <span className="shrink-0 select-none whitespace-pre" aria-hidden="true">
      <span className="text-lime">marcelo</span>
      <span className="text-text-3">@</span>
      <span className="text-cyan">leal</span>
      <span className="text-text-3">:</span>
      <span className="text-violet-text">~</span>
      <span className="text-text-2">$</span>
      {compact ? "" : " "}
    </span>
  );
}

/* --------------------------------------------------------------- terminal */

export type TerminalClientProps = {
  data: TerminalData;
  variant: "inline" | "overlay";
  className?: string;
};

export function TerminalClient({ data, variant, className }: TerminalClientProps) {
  const s = data.strings;
  const { isOpen, closeTerminal, pending, consumeCommand } = useTerminal();
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const reduced = useReducedMotion();
  const uid = useId();

  const [entries, setEntries] = useState<Entry[]>(() => initialEntries(data, variant === "inline"));
  const [value, setValue] = useState("");
  const [sel, setSel] = useState(0);
  const [focused, setFocused] = useState(false);
  // A saída passou da caixa e há conteúdo abaixo (no celular, o orçamento e os últimos registros).
  const [more, setMore] = useState(false);
  // Linhas do ranking abaixo da dobra da caixa (a pílula diz quantas).
  const [moreRows, setMoreRows] = useState(0);
  /** Resto curto abaixo (até ~48 px): só o degradê no pé, sem a pílula prometer o que não há. */
  const [fadeMore, setFadeMore] = useState(false);
  const [live, setLive] = useState("");
  const historyRef = useRef<string[]>([]);
  const histPos = useRef<number>(-1);
  const draft = useRef("");
  const inputRef = useRef<HTMLInputElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  // Só gruda no fim depois do primeiro comando: ao montar, o banner fica à vista.
  const stick = useRef(false);
  /** Alinha a saída ao último bloco (preenchido pelo efeito de rolagem). */
  const alignRef = useRef<() => void>(() => {});
  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const timers = useRef<number[]>([]);
  const consumed = useRef<number | null>(null);

  const overlay = variant === "overlay";
  const active = overlay ? isOpen : true;

  // Sugestões numa linha rolável (celular e gaveta estreita): data-more enquanto há chip à
  // direita fora da vista. O CSS esmaece a borda e mostra "›" só nesse caso; no fim da
  // linha, o último chip aparece inteiro, sem máscara.
  useEffect(() => {
    const row = chipsRef.current;
    if (!active || !row) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      if (row.scrollLeft + row.clientWidth < row.scrollWidth - 2) row.dataset.more = "";
      else delete row.dataset.more;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    const ro = new ResizeObserver(schedule);
    ro.observe(row);
    row.addEventListener("scroll", schedule, { passive: true });
    return () => {
      ro.disconnect();
      row.removeEventListener("scroll", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active]);
  // Com a pilha do hero à vista, o overlay vira gaveta (sem véu): o comando acende a camada na frente do usuário.
  const graphOn = useSyncExternalStore(onHeroVisualVisibility, isHeroVisualVisible, () => false);
  const drawer = overlay && graphOn;
  const isHome = normalizePath(pathname) === normalizePath(data.homePath);

  useEffect(() => {
    historyRef.current = getHistory();
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, []);

  /* ---- navegação */
  const go = useCallback(
    (href: string, opts: { close?: boolean } = {}) => {
      const [path = "/", hash] = href.split("#");
      const samePage = normalizePath(path || "/") === normalizePath(pathname);
      if (opts.close && overlay) closeTerminal();
      if (samePage && hash) {
        const el = document.getElementById(hash);
        if (el) {
          if (overlay) closeTerminal();
          el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
          history.replaceState(null, "", `#${hash}`);
          return;
        }
      }
      router.push(href);
    },
    [pathname, overlay, closeTerminal, router, reduced],
  );

  const showGraph = useCallback(() => {
    if (overlay) closeTerminal();
    if (isHome) window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    else router.push(data.homePath);
  }, [overlay, closeTerminal, isHome, reduced, router, data.homePath]);

  /* ---- consulta real */
  const runQuery = useCallback(async (entryId: number, q: string, pin?: string) => {
    try {
      const [index, mod] = await Promise.all([loadIndex(), loadQuery()]);
      // Nó clicado no grafo: a linha dele sobe para o topo (◆), para o ponto clicado e o
      // #1 do ranking serem o mesmo; sem casamento, a linha sai direto do registro.
      const { result, pinned } = pinResult(index, mod, q, pin);
      const ids = result.lines.map((l) => nodeId(l));
      const top = Math.max(...result.lines.map((l) => l.score), 1);
      const weights = result.lines.map((l, i) => (i === pinned ? 1 : Math.max(0.15, l.score / top)));
      // O clicado não entra na numeração (◆): o ranking 1..N segue só os pontos, sem um "#1"
      // que pontua menos que o #2.
      const labels = result.lines.map((l, i) => (i === pinned && l.score === 0 ? `◆ ${l.key}` : `${rankMark(i, pinned)} ${l.key} · ${l.score}`));
      highlightNodes(ids, { weights, labels, source: "terminal" });
      const graph = ids.length > 0 && isHeroVisualVisible();
      // O ranking chega depois do eco: garante que ele entre na vista.
      stick.current = true;
      requestAnimationFrame(() => requestAnimationFrame(() => alignRef.current()));
      // A gaveta pode mudar de altura enquanto a página sobe até o grafo: alinha de novo.
      for (const ms of [450, 900, 1600])
        timers.current.push(
          window.setTimeout(() => {
            stick.current = true;
            alignRef.current();
          }, ms),
        );
      setEntries((list) =>
        list.map((e) =>
          e.id === entryId ? { ...e, query: { status: "done", q, result, ids, weights, labels, graph, pinned } } : e,
        ),
      );
      setLive(
        `${q}: ${result.lines.map((l, i) => `${i === pinned ? `${s.queryPinned}:` : `${rankNum(i, pinned)}.`} ${l.kind} ${l.key}`).join("; ")}. ${result.usedTokens} / ${result.budget} tokens.`,
      );
    } catch {
      setEntries((list) => list.map((e) => (e.id === entryId ? { ...e, query: { status: "error", q } } : e)));
      setLive(s.queryError);
    }
  }, [s.queryError, s.queryPinned]);

  /* ---- consulta inicial (inline): resolvida em silêncio quando a caixa se aproxima da vista */
  useEffect(() => {
    if (overlay) return;
    const first = entries.find((e) => e.static && e.query?.status === "loading");
    const box = scrollRef.current;
    if (!first || !box) return;
    const q = first.query!.q;
    let cancelled = false;
    const solve = async () => {
      try {
        const [index, mod] = await Promise.all([loadIndex(), loadQuery()]);
        if (cancelled) return;
        const result = mod.query(index, q, { budgetTokens: 350 });
        const ids = result.lines.map((l) => nodeId(l));
        const top = Math.max(...result.lines.map((l) => l.score), 1);
        const weights = result.lines.map((l) => Math.max(0.15, l.score / top));
        const labels = result.lines.map((l, i) => `#${i + 1} ${l.key} · ${l.score}`);
        setEntries((list) =>
          list.map((e) =>
            e.id === first.id ? { ...e, query: { status: "done", q, result, ids, weights, labels, graph: false } } : e,
          ),
        );
      } catch {
        if (!cancelled) setEntries((list) => list.map((e) => (e.id === first.id ? { ...e, query: { status: "error", q } } : e)));
      }
    };
    const io = new IntersectionObserver(
      (items) => {
        if (!items.some((it) => it.isIntersecting)) return;
        io.disconnect();
        void solve();
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(box);
    return () => {
      cancelled = true;
      io.disconnect();
    };
    // Só na montagem: a entrada inicial é única.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlay]);

  /* ---- execução */
  const execute = useCallback(
    (raw: string, pin?: string) => {
      const cmd = raw.trim();
      stick.current = true;
      if (!cmd) {
        setEntries((l) => [...l, { id: nextId(), cmd: "", lines: [] }]);
        return;
      }
      const hist = historyRef.current;
      if (hist[hist.length - 1] !== cmd) {
        hist.push(cmd);
        writeHistory(hist);
      }
      histPos.current = -1;
      const out = run(data, cmd, { pathname, history: hist, overlay });
      const eff = out.effect;
      if (eff?.type === "clear") {
        clearHighlight();
        setEntries([]);
        setLive("");
        return;
      }
      if (eff?.type === "exit") {
        closeTerminal();
        return;
      }
      const id = nextId();
      if (eff?.type === "query") {
        // Gaveta: sobe até o grafo (ao lado ou acima da gaveta) para ver os nós acenderem.
        if (drawer && isHome && window.scrollY > 0)
          window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
        setEntries((l) => [...l, { id, cmd, lines: [], query: { status: "loading", q: eff.q } }]);
        void runQuery(id, eff.q, pin);
        return;
      }
      setEntries((l) => [...l, { id, cmd, lines: out.lines }]);
      setLive(`${fill(s.live.ran, { cmd })} ${plainText(out.lines)}`);
      if (eff?.type === "layer") {
        highlightNodes([`layer:${eff.layer}`], { labels: [cmd], source: "terminal-layer" });
      }
      if (eff?.type === "navigate") {
        const t = window.setTimeout(() => go(eff.href, { close: eff.close }), reduced ? 0 : (eff.delayMs ?? 0));
        timers.current.push(t);
      }
    },
    [data, pathname, overlay, closeTerminal, runQuery, s.live.ran, go, reduced, drawer, isHome],
  );

  /* ---- comandos vindos do provider (paleta, header, hero) */
  useEffect(() => {
    if (!pending || !active) return;
    if (variant === "inline" && isOpen) return;
    const { id, cmd, pin } = pending;
    consumeCommand(id);
    if (consumed.current === id) return;
    consumed.current = id;
    // Aberto por um comando (camada da pilha, paleta, header): a abertura ainda só tem o
    // banner e o help inicial. O help sai (o banner já diz "digite help") e a saída do
    // comando pedido fica no alto da caixa, sem rolar por baixo da lista de comandos.
    setEntries((l) => (l.length === 2 && l.every((e) => e.static) && l[1]?.cmd === "help" ? l.slice(0, 1) : l));
    queueMicrotask(() => execute(cmd, pin));
  }, [pending, active, variant, isOpen, consumeCommand, execute]);

  /* ---- foco do overlay */
  useEffect(() => {
    if (!overlay) return;
    if (isOpen) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      // Depois do primeiro quadro do painel (rAF + tarefa): o layout já foi feito pelo quadro,
      // e o focus() não força outro.
      // Toque: o foco vai para o diálogo, não para o campo. No Android, foco no campo logo
      // após o gesto abre o teclado por cima da saída que a pessoa acabou de pedir; o
      // teclado só sobe quando ela toca no prompt (focusInput).
      const target = coarse() ? dialogRef.current : inputRef.current;
      let t = 0;
      const raf = requestAnimationFrame(() => {
        t = window.setTimeout(() => target?.focus({ preventScroll: true }), 0);
      });
      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(t);
      };
    }
    const el = returnFocus.current;
    returnFocus.current = null;
    if (el && document.contains(el)) el.focus({ preventScroll: true });
  }, [overlay, isOpen]);

  /* ---- rolagem: gruda no fim enquanto a saída cresce */
  useEffect(() => {
    const box = scrollRef.current;
    const inner = contentRef.current;
    if (!box || !inner) return;
    const checkMore = () => {
      // Resto real abaixo: o pé da caixa esmaece (nada fica cortado sem aviso). A pílula só
      // aparece quando falta mais que ~2 linhas; abaixo disso ela cobriria o próprio fecho.
      const rest = box.scrollHeight - box.scrollTop - box.clientHeight;
      let n = 0;
      let pill = rest > 48;
      if (pill) {
        const last = inner.lastElementChild;
        const boxBottom = box.getBoundingClientRect().bottom;
        // Só as linhas do ranking do último bloco (as de dados têm --i no style).
        const rows = last?.querySelectorAll<HTMLElement>('[role="row"][style]');
        if (rows?.length) {
          const fold = boxBottom - 40;
          for (const r of rows) if (r.getBoundingClientRect().top > fold) n++;
        }
        // O ORÇAMENTO fecha a consulta: com o ranking inteiro à vista e a barra visível (ou
        // cortada no pé), a pílula cairia sobre ela. Abaixo dela só há o rodapé da consulta,
        // então basta o degradê curto do pé.
        const meter = last?.querySelector<HTMLElement>('[role="meter"]');
        if (n === 0 && meter && meter.getBoundingClientRect().top < boxBottom) pill = false;
      }
      setFadeMore(rest > 4);
      setMore(pill);
      setMoreRows(n);
      // Topo rolado: a linha cortada sob a barra de título esmaece (corte intencional).
      if (box.scrollTop > 4) box.dataset.scrolled = "";
      else delete box.dataset.scrolled;
    };
    // Última posição posta pelo próprio align: o evento de scroll que ela gera chega
    // um quadro depois, quando a saída já pode ter crescido; não é rolagem de quem lê
    // e não pode desligar o "grudar no fim".
    let programmatic = -1;
    const onScroll = () => {
      if (Math.abs(box.scrollTop - programmatic) > 1) stick.current = box.scrollHeight - box.scrollTop - box.clientHeight < 48;
      checkMore();
    };
    // Rola até o início do bloco novo (eco do comando), não até o fim: o topo do
    // ranking nunca fica cortado. Blocos curtos continuam colados no fim.
    const align = () => {
      const lastEl = inner.lastElementChild as HTMLElement | null;
      const bottom = box.scrollHeight - box.clientHeight;
      const boxTop = box.getBoundingClientRect().top;
      // Posição pela geometria (não por offsetTop): vale qualquer que seja o offsetParent.
      const top = lastEl ? lastEl.getBoundingClientRect().top - boxTop + box.scrollTop - 8 : bottom;
      // Primeira linha da resposta (logo abaixo do eco): o cabeçalho do que se pediu.
      const head = lastEl?.children[1] as HTMLElement | undefined;
      const headTop = head ? head.getBoundingClientRect().top - boxTop + box.scrollTop - 6 : top;
      // Se, alinhado pelo eco, sobrar só um resto curto abaixo (a linha de dica do fim),
      // sacrifica o eco, nunca o cabeçalho da resposta: rola até o fim, mas no máximo
      // até a primeira linha da saída, que fica inteira no topo.
      let target = bottom - top <= 64 ? Math.min(bottom, headTop) : Math.min(bottom, top);
      // Se a barra do ORÇAMENTO ficaria no degradê do pé, rola o bastante para ela entrar
      // inteira, sacrificando o eco, nunca o cabeçalho da resposta.
      const meter = lastEl?.querySelector<HTMLElement>('[role="meter"]');
      if (meter) {
        const need = meter.getBoundingClientRect().bottom - boxTop + box.scrollTop + 36 - box.clientHeight;
        // Só quando ela cabe de fato: se nem sem o eco ela entra, o eco fica e a pílula avisa.
        if (need > target && need <= headTop) target = Math.min(bottom, need);
      }
      box.scrollTop = Math.max(0, target);
      programmatic = box.scrollTop;
    };
    alignRef.current = align;
    const ro = new ResizeObserver(() => {
      if (stick.current) align();
      checkMore();
    });
    box.addEventListener("scroll", onScroll, { passive: true });
    ro.observe(inner);
    // A caixa também muda de altura (overlay ↔ gaveta ao lado do grafo).
    ro.observe(box);
    // Ao montar, mostra o começo (banner); comandos novos alinham pelo próprio eco. A leitura
    // de geometria vai para o quadro seguinte: na abertura (efeito do keydown) ela forçava o
    // layout do painel recém-montado antes do primeiro quadro da entrada. O ResizeObserver
    // acima já realinha quando o conteúdo assenta.
    const first = requestAnimationFrame(() => {
      if (stick.current) align();
      else box.scrollTop = 0;
    });
    return () => {
      cancelAnimationFrame(first);
      box.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
    // `drawer`: gaveta ↔ overlay troca o elemento da saída; o observador acompanha o novo.
  }, [active, drawer]);

  /* ---- espelho do input acompanha a rolagem horizontal */
  useLayoutEffect(() => {
    const input = inputRef.current;
    const mirror = mirrorRef.current;
    if (!input || !mirror) return;
    // Campo vazio (a abertura): nada a acompanhar, e ler scrollLeft forçaria o layout.
    mirror.style.transform = value ? `translateX(${-input.scrollLeft}px)` : "";
  }, [value, sel]);

  const syncSel = () => {
    const el = inputRef.current;
    if (el) setSel(el.selectionStart ?? el.value.length);
  };

  const setInput = (v: string) => {
    setValue(v);
    setSel(v.length);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) {
        el.setSelectionRange(v.length, v.length);
        el.scrollLeft = el.scrollWidth;
      }
    });
  };

  function onKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    const hist = historyRef.current;
    if (e.key === "Enter") {
      e.preventDefault();
      execute(value);
      setInput("");
      return;
    }
    if (e.key === "ArrowUp") {
      if (hist.length === 0) return;
      e.preventDefault();
      if (histPos.current === -1) {
        draft.current = value;
        histPos.current = hist.length - 1;
      } else histPos.current = Math.max(0, histPos.current - 1);
      setInput(hist[histPos.current] ?? "");
      return;
    }
    if (e.key === "ArrowDown") {
      if (histPos.current === -1) return;
      e.preventDefault();
      histPos.current += 1;
      if (histPos.current >= hist.length) {
        histPos.current = -1;
        setInput(draft.current);
      } else setInput(hist[histPos.current] ?? "");
      return;
    }
    if (e.key === "Tab" && !e.shiftKey && value.trim() !== "") {
      const c = complete(data, value);
      // Sem completação: como num shell, Tab não faz nada (e o foco fica no prompt).
      e.preventDefault();
      if (!c) return;
      setInput(c.value);
      if (c.options.length > 1) {
        stick.current = true;
        setEntries((l) => [
          ...l,
          {
            id: nextId(),
            cmd: value,
            static: true,
            lines: [[{ t: `${s.completions} `, tone: "dim" }, ...c.options.flatMap((o) => [{ t: o, tone: "lime" as Tone }, { t: "  " }])]],
          },
        ]);
      }
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      execute("clear");
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === "c" && (e.currentTarget.selectionStart === e.currentTarget.selectionEnd)) {
      e.preventDefault();
      setEntries((l) => [...l, { id: nextId(), cmd: `${value}^C`, lines: [], static: true }]);
      setInput("");
      return;
    }
    if (e.key === "`" && overlay && value === "") {
      e.preventDefault();
      closeTerminal();
    }
  }

  /* ---- foco preso no diálogo (overlay) */
  /**
   * Teclado físico num aparelho de toque (iPad com teclado, Android com BT): o campo não
   * recebe foco ao abrir, então a primeira tecla imprimível no diálogo leva o foco para ele
   * e entra no comando, em vez de se perder.
   */
  function typeToInput(e: ReactKeyboardEvent<HTMLElement>) {
    const input = inputRef.current;
    if (!input || document.activeElement === input || e.defaultPrevented) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, [contenteditable='true']")) return;
    e.preventDefault();
    input.focus();
    const next = value + e.key;
    setValue(next);
    setSel(next.length);
    histPos.current = -1;
  }

  function onDialogKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      closeTerminal();
      return;
    }
    typeToInput(e);
    if (e.key !== "Tab" || !dialogRef.current) return;
    const f = dialogRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (f.length === 0) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  }

  const handlers: SegHandlers = {
    onCmd: (cmd) => {
      execute(cmd);
      // Toque: sem foco no campo (o teclado virtual cobriria a saída nova).
      if (!coarse()) inputRef.current?.focus({ preventScroll: true });
    },
    onHref: (href, e) => {
      e.preventDefault();
      go(href, { close: true });
    },
  };

  const focusInput = (e: ReactMouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest("button, a, input")) return;
    if (window.getSelection()?.toString()) return;
    inputRef.current?.focus({ preventScroll: true });
  };

  if (!active) return null;

  const last = entries[entries.length - 1];
  const before = value.slice(0, sel);
  const at = value.slice(sel, sel + 1) || " ";
  const after = value.slice(sel + 1);
  const outputId = `${uid}-out`;
  const inputId = `${uid}-in`;

  const panel = (
    <div className={`${styles.frame} ${className ?? ""}`} data-query={last?.query ? "" : undefined}>
      <div className={`${styles.inner} font-mono text-[13px] leading-relaxed sm:text-sm`}>
        {/* barra de título */}
        <div className="relative z-[1] flex items-center gap-3 border-b border-border px-4 py-2.5">
          {/* Barra de título em mono, sem os três pontos de semáforo (clichê de mockup). */}
          <span className="min-w-0 flex-1 truncate text-label text-text-3">
            <span className="text-lime" aria-hidden="true">{">_ "}</span>
            {s.title}
          </span>
          <span className="hidden items-center gap-2 text-label text-text-3 sm:flex">
            <span className={styles.live} aria-hidden="true" />
            {s.status}
          </span>
          {overlay ? (
            <button
              type="button"
              onClick={closeTerminal}
              aria-label={s.close}
              className={`${styles.closeBtn} rounded-sm border border-border px-2 py-0.5 text-label text-text-2 transition-colors hover:border-magenta hover:text-magenta`}
            >
              {/* Mouse/teclado: a tecla "esc". Toque: um ✕ com alvo de 44 px. */}
              <span className={styles.closeKey} aria-hidden="true">
                {s.closeHint}
              </span>
              <span className={styles.closeX} aria-hidden="true">
                ✕
              </span>
            </button>
          ) : null}
        </div>

        {/* saída */}
        <div className="relative">
        <div
          ref={scrollRef}
          id={outputId}
          role="log"
          aria-live="off"
          aria-label={s.outputLabel}
          tabIndex={0}
          onClick={focusInput}
          data-more={fadeMore ? (more ? "" : "soft") : undefined}
          className={`${styles.output} relative z-[1] overflow-y-auto px-4 pt-3 ${drawer ? "h-[34dvh] sm:h-[30dvh] lg:h-[calc(100dvh-var(--header-h)-17rem)]" : overlay ? "h-[min(64dvh,34rem)] sm:h-[min(50dvh,30rem)]" : "h-[24rem] sm:h-[27rem] lg:h-[47rem]"}`}
        >
          <div ref={contentRef} className="space-y-3 pb-2">
            {entries.map((e) => {
              const animate = !reduced && !e.static && e === last;
              return (
                <div key={e.id} className={e.static ? undefined : styles.entryIn}>
                  {e.cmd !== undefined ? (
                    <div className="flex min-w-0 gap-2">
                      <Prompt compact />
                      <span className="min-w-0 [overflow-wrap:anywhere] text-text">{softBreaks(e.cmd)}</span>
                    </div>
                  ) : null}
                  {e.lines.length > 0 ? (
                    <div className="mt-0.5">
                      <TypedLines lines={e.lines} animate={animate} h={handlers} />
                    </div>
                  ) : null}
                  {e.query ? (
                    <div className="mt-1">
                      <QueryView state={e.query} data={data} animate={!reduced && e === last} h={handlers} onGraph={showGraph} />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
          {more ? (
            <button
              type="button"
              className={styles.more}
              onClick={() => {
                const box = scrollRef.current;
                if (box) box.scrollTo({ top: box.scrollHeight, behavior: reduced ? "auto" : "smooth" });
              }}
            >
              <span aria-hidden="true">↓</span>{" "}
              {moreRows > 0 ? (moreRows === 1 ? s.moreRows.one : fill(s.moreRows.other, { count: moreRows })) : s.moreBelow}
            </button>
          ) : null}
        </div>

        {/* prompt */}
        <div className="relative z-[1] flex items-center gap-2 px-4 pb-3 pt-1" onClick={focusInput}>
          <Prompt compact />
          <div className="relative min-w-0 flex-1 overflow-hidden text-base sm:text-sm">
            <div ref={mirrorRef} className={`${styles.mirror} text-text`} aria-hidden="true">
              {before}
              <span className={focused ? styles.caretBlock : styles.caretIdle} key={`${value}:${sel}`}>
                {at}
              </span>
              {after}
              {/* Toque: o campo não pega foco sozinho (o teclado cobriria a saída); a dica diz onde tocar. */}
              {!focused && !value ? <span className={styles.tapHint}>{s.tapToType}</span> : null}
            </div>
            <label htmlFor={inputId} className="sr-only">
              {s.inputLabel}
            </label>
            <input
              ref={inputRef}
              id={inputId}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setSel(e.target.selectionStart ?? e.target.value.length);
                histPos.current = -1;
              }}
              onSelect={syncSel}
              onKeyDown={onKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              aria-controls={outputId}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="send"
              className="absolute inset-0 w-full bg-transparent text-transparent caret-transparent outline-none selection:bg-lime/40 focus-visible:outline-none focus-visible:shadow-none"
            />
          </div>
        </div>

        {/* sugestões clicáveis */}
        {/* No celular as sugestões são uma linha rolável (chips de 40 px para o toque; em
            várias linhas comiam a altura da saída). A partir de 640 px, quebram em linhas. */}
        <div className={`${styles.chipsBar} relative z-[1] border-t border-border px-4 py-2.5`}>
          <div
            ref={chipsRef}
            role="group"
            aria-label={fill(s.suggestionsGroup, { count: s.suggested.length })}
            className={`flex items-center gap-1.5 flex-nowrap overflow-x-auto sm:flex-wrap sm:overflow-visible ${styles.chipsRow}`}
          >
            <span className="label-mono mr-1">{s.suggestionsLabel}</span>
            {s.suggested.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => handlers.onCmd(cmd)}
                className={`${styles.chip} shrink-0 rounded-xs border border-border bg-bg-2/60 px-2 py-1 text-[12px] text-text-2`}
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {live}
        </div>
      </div>
    </div>
  );

  if (!overlay)
    return (
      <div role="region" aria-label={s.regionLabel}>
        {panel}
      </div>
    );

  if (drawer)
    return (
      <div className="pointer-events-none fixed inset-0 z-[70]">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="false"
          tabIndex={-1}
          data-terminal-drawer=""
          aria-label={s.dialogLabel}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              closeTerminal();
              return;
            }
            typeToInput(e);
          }}
          className={`${styles.drawer} pointer-events-auto outline-none absolute inset-x-0 bottom-0 px-3 pb-3 lg:inset-x-auto lg:bottom-6 lg:top-[calc(var(--header-h)+1rem)] lg:px-0 lg:pb-0`}
        >
          {panel}
        </div>
      </div>
    );

  return (
    <div className="fixed inset-0 z-[70]">
      <div className={`${styles.backdrop} absolute inset-0 bg-bg/55 backdrop-blur-[3px]`} onClick={closeTerminal} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-label={s.dialogLabel}
        onKeyDown={onDialogKeyDown}
        className={`${styles.sheet} outline-none absolute inset-x-0 bottom-0 mx-auto w-full max-w-4xl px-3 pb-3 sm:px-6 sm:pb-6`}
      >
        {panel}
      </div>
    </div>
  );
}

/**
 * Eco do comando: a quebra cai depois de cada "/" (<wbr>), nunca no meio de um
 * segmento como "[tipo]". Um segmento maior que a linha ainda quebra (overflow-wrap).
 */
function softBreaks(cmd: string) {
  if (!cmd.includes("/")) return cmd;
  const parts = cmd.split("/");
  return parts.map((p, i) => (
    <Fragment key={i}>
      {p}
      {i < parts.length - 1 ? (
        <>
          /<wbr />
        </>
      ) : null}
    </Fragment>
  ));
}
