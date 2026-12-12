"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { fill, fold } from "./engine";
import type { PaletteData } from "./terminal-data";
import { useTerminal } from "./terminal-provider";
import { useReducedMotion } from "./use-reduced-motion";
import styles from "./terminal.module.css";

type Group = "sections" | "work" | "showcase" | "actions" | "terminal";

type Item = {
  id: string;
  group: Group;
  label: string;
  /** Texto à direita (atalho, caminho, período). */
  hint?: string;
  glyph: string;
  tone: string;
  keywords: string;
  run: () => void | "keep";
};

/* ------------------------------------------------------- palavras-chave */

const AGENTS_KW = "codex agy antigravity gemini opencode omp oh-my-pi claude claude-code openclaude hermes agentes agents ia ai";
/** Termos que levam a cada seção além do nome e da âncora (PT e EN juntos). */
const SECTION_KW: Record<string, string> = {
  sobre: "sobre about quem sou who am i whoami perfil profile retrato portrait foto photo marcelo",
  trabalho: "estudos casos work cases projetos projects",
  metodo: `${AGENTS_KW} pipeline protocolo protocol worktree gate memoria memory hooks mcp`,
  trajetoria: "experiencia experience carreira career sga empresa company api firebase aws ec2 dynamodb cognito nfc-e nfce atualizador updater dashboards pedidos orders restaurante restaurant",
  stack: "tecnologias technologies nestjs next react python aws firebase dynamodb postgresql nfc-e nfs-e",
};
/** Termos de cada estudo além do número. */
const CASE_KW: Record<string, string> = {
  "community-memory": `${AGENTS_KW} ecossistema ecosystem memoria memory hooks mcp time team mapas maps gitlab`,
  "foco-contabilidade": "foco contabilidade accounting nestjs nfs-e nfse expo electron tino fator r",
  "mapa-de-projeto": "mapa map rag lexical tokens benchmark",
};

/* ------------------------------------------------------------- fuzzy */

type Match = { score: number; marks: number[] };

/** Subsequência com bônus para início de palavra e sequência contígua. */
function subseq(hay: string, needle: string, start = 0): Match | null {
  let score = 0;
  let from = start;
  let prev = -2;
  const marks: number[] = [];
  for (const ch of needle) {
    const i = hay.indexOf(ch, from);
    if (i === -1) return null;
    const boundary = i === 0 || /[\s\-·/—]/.test(hay[i - 1] ?? "");
    score += 1 + (i === prev + 1 ? 3 : 0) + (boundary ? 4 : 0) - Math.min(i - from, 6) * 0.15;
    marks.push(i);
    prev = i;
    from = i + 1;
  }
  return { score, marks };
}

/**
 * A subsequência gulosa pega a primeira letra que achar ("h" de "oh-my-pi"
 * antes de "hermes"); por isso também tenta começar em cada ocorrência
 * literal do termo e fica com a melhor pontuação.
 */
function best(hay: string, needle: string): Match | null {
  let top = subseq(hay, needle);
  for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + 1)) {
    const m = subseq(hay, needle, i);
    if (m && (!top || m.score > top.score)) top = m;
  }
  return top;
}

function fuzzy(item: Item, q: string): Match | null {
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length === 0) return { score: 0, marks: [] };
  const label = fold(item.label);
  const hay = `${label} ${fold(item.keywords)}`;
  let total = 0;
  for (const w of words) {
    const m = best(hay, w);
    // Letras soltas (o-m-p espalhado em "Copiar o link") não contam como resultado.
    if (!m || m.score < w.length * 2.5) return null;
    total += m.score;
  }
  // Marcas só no rótulo, para destacar o que casou.
  const marks = new Set<number>();
  for (const w of words) {
    const m = best(label, w);
    if (m) m.marks.forEach((i) => marks.add(i));
  }
  if (label.startsWith(words.join(" "))) total += 6;
  return { score: total, marks: [...marks] };
}

function Highlighted({ text, marks }: { text: string; marks: number[] }) {
  if (marks.length === 0) return <>{text}</>;
  const set = new Set(marks);
  const out: ReactNode[] = [];
  let buf = "";
  let on = false;
  const flush = (k: number) => {
    if (!buf) return;
    out.push(on ? <span key={k} className={styles.mark}>{buf}</span> : buf);
    buf = "";
  };
  [...text].forEach((ch, i) => {
    const m = set.has(i);
    if (m !== on) {
      flush(i);
      on = m;
    }
    buf += ch;
  });
  flush(text.length);
  return <>{out}</>;
}

function normalizePath(pathname: string): string {
  const p = pathname.replace(/^\/pt(?=\/|$)/, "").replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

/* ------------------------------------------------------------ paleta */

const NARROW = "(max-width: 479px)";
function subscribeNarrow(cb: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getNarrow = () => window.matchMedia(NARROW).matches;

export function CommandPaletteClient({ data }: { data: PaletteData }) {
  const { isPaletteOpen, closePalette, openTerminal, runCommand } = useTerminal();
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const reduced = useReducedMotion();
  const s = data.strings;
  const uid = useId();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState("");
  const narrow = useSyncExternalStore(subscribeNarrow, getNarrow, () => false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const here = normalizePath(pathname);
  const isHome = here === normalizePath(data.homePath);

  const go = useCallback(
    (href: string) => {
      const [path = "/", hash] = href.split("#");
      if (hash && normalizePath(path || "/") === here) {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
          history.replaceState(null, "", `#${hash}`);
          return;
        }
      }
      router.push(href);
    },
    [here, reduced, router],
  );

  const items = useMemo<Item[]>(() => {
    const list: Item[] = [];
    for (const sec of data.sections)
      list.push({
        id: `sec-${sec.id}`,
        group: "sections",
        label: sec.label,
        hint: `#${sec.anchor}`,
        glyph: "§",
        tone: "text-cyan",
        keywords: `${sec.anchor} ${sec.id} ${SECTION_KW[sec.id] ?? ""}`,
        run: () => go(sec.href),
      });
    for (const c of data.cases)
      list.push({
        id: `case-${c.id}`,
        group: "work",
        label: c.title,
        hint: c.period,
        glyph: c.number,
        tone: "text-magenta",
        keywords: `${c.id} ${c.number} estudo case study ${CASE_KW[c.id] ?? ""}`,
        run: () => router.push(c.href),
      });
    for (const v of data.showcase)
      list.push({
        id: `vit-${v.id}`,
        group: "showcase",
        label: v.label,
        hint: "vitrine",
        glyph: "▣",
        tone: "text-magenta",
        keywords: `foco vitrine showcase ${v.id} capturas telas screens`,
        run: () => {
          const [path] = v.href.split("#");
          if (normalizePath(path) === here) {
            history.replaceState(null, "", `#${v.href.split("#")[1]}`);
            window.dispatchEvent(new HashChangeEvent("hashchange"));
          } else router.push(v.href);
        },
      });
    const other = data.alternates[here] ?? data.alternates[normalizePath(data.homePath)] ?? "/";
    list.push(
      {
        id: "act-terminal",
        group: "actions",
        label: s.actions.openTerminal,
        hint: "`",
        glyph: ">_",
        tone: "text-lime",
        keywords: "terminal shell console cli",
        run: () => openTerminal(),
      },
      {
        id: "act-query",
        group: "actions",
        label: s.actions.runQuery,
        hint: data.querySample,
        glyph: "⌕",
        tone: "text-lime",
        keywords: "consulta query mapa map rag grafo graph nfse",
        run: () => runCommand(data.querySample),
      },
      {
        id: "act-lang",
        group: "actions",
        label: s.actions.switchLang,
        hint: data.lang === "pt" ? "EN" : "PT",
        glyph: "⇄",
        tone: "text-violet-text",
        keywords: "idioma language lang english portugues ingles",
        run: () => router.push(other),
      },
      {
        id: "act-copy",
        group: "actions",
        label: s.actions.copyLink,
        glyph: "⧉",
        tone: "text-violet-text",
        keywords: "copiar copy link url compartilhar share",
        run: () => {
          const url = window.location.href;
          const done = (ok: boolean) => {
            setStatus(ok ? s.actions.copied : s.actions.copyFailed);
            window.setTimeout(closePalette, ok ? 900 : 1800);
          };
          if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(() => done(true), () => done(false));
          else done(false);
          return "keep";
        },
      },
      {
        id: "act-contact",
        group: "actions",
        label: s.actions.contact,
        hint: `#${data.contactHref.split("#")[1] ?? ""}`,
        glyph: "@",
        tone: "text-cyan",
        keywords: "contato contact email e-mail mensagem message formulario form",
        run: () => go(data.contactHref),
      },
      {
        id: "act-top",
        group: "actions",
        label: s.actions.top,
        glyph: "↑",
        tone: "text-text-2",
        keywords: "topo top inicio home hero grafo graph",
        run: () => {
          if (isHome) window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
          else router.push(data.homePath);
        },
      },
    );
    for (const t of data.terminalCommands)
      list.push({
        id: `term-${t.cmd}`,
        group: "terminal",
        label: t.label,
        glyph: "$",
        tone: "text-lime",
        keywords: `${t.cmd} terminal ${t.keywords ?? ""}`,
        run: () => runCommand(t.cmd),
      });
    return list;
  }, [data, s, go, router, here, openTerminal, runCommand, closePalette, isHome, reduced]);

  const results = useMemo(() => {
    const fq = fold(q.trim());
    if (!fq) return items.map((item) => ({ item, marks: [] as number[] }));
    const words = fq.split(/\s+/).filter(Boolean);
    // Termo inteiro no começo de uma palavra ("omp", não o "omp" de "compartilhar").
    const literal = (item: Item) => {
      const hay = fold(`${item.label} ${item.keywords}`);
      return words.every((w) => {
        for (let i = hay.indexOf(w); i !== -1; i = hay.indexOf(w, i + 1)) {
          if (i === 0 || /[\s\-·/—(]/.test(hay[i - 1] ?? "")) return true;
        }
        return false;
      });
    };
    const all = items
      .map((item) => ({ item, m: fuzzy(item, fq) }))
      .filter((r): r is { item: Item; m: Match } => r.m !== null);
    // Se algum resultado tem o termo por inteiro, as letras espalhadas saem.
    const hits = (all.some((r) => literal(r.item)) ? all.filter((r) => literal(r.item)) : all)
      // Sugestões de terminal só quando o termo aparece de fato nelas (nada de letras espalhadas).
      .filter((r) => r.item.group !== "terminal" || fold(`${r.item.label} ${r.item.keywords}`).includes(fq))
      .sort((a, b) => b.m.score - a.m.score);
    // Corta os casamentos fracos (letras espalhadas) e agrupa por grupo,
    // na ordem do melhor resultado de cada grupo.
    const topScore = hits[0]?.m.score ?? 0;
    const strong = hits.filter((h) => h.m.score >= topScore * 0.45);
    const order: Group[] = [];
    for (const h of strong) if (!order.includes(h.item.group)) order.push(h.item.group);
    return order.flatMap((g) => strong.filter((h) => h.item.group === g).map(({ item, m }) => ({ item, marks: m.marks })));
  }, [items, q]);

  /* Foco depois do quadro seguinte, não dentro do keydown do Ctrl+K: focar no commit
     forçava o layout do diálogo recém-montado (com o blur da página) dentro do handler
     (~37 ms de INP). Um quadro (~16 ms) é menos que o tempo de soltar o Ctrl e digitar. */
  useLayoutEffect(() => {
    if (!isPaletteOpen) return;
    // rAF duplo: o primeiro quadro faz estilo e layout do diálogo recém-aberto; o focus()
    // vai no início do quadro seguinte, com o layout já limpo (rAF + setTimeout às vezes
    // caía antes da pintura e forçava ~46 ms de layout síncrono).
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    });
    return () => cancelAnimationFrame(id);
  }, [isPaletteOpen]);

  /* abre/fecha: rolagem da página e estado */
  useEffect(() => {
    if (!isPaletteOpen) return;
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    /* Trava a rolagem sem tocar no <html>: trocar o overflow da raiz invalidava o estilo e o
       layout do documento inteiro (~2 mil nós) no quadro da abertura. Aqui só a roda e o
       toque fora da lista são barrados; a lista rola sozinha (overscroll-behavior: contain). */
    const root = rootRef.current;
    const block = (e: Event) => {
      const list = listRef.current;
      if (list && e.target instanceof Node && list.contains(e.target) && list.scrollHeight > list.clientHeight) return;
      if (e.cancelable) e.preventDefault();
    };
    root?.addEventListener("wheel", block, { passive: false });
    root?.addEventListener("touchmove", block, { passive: false });
    return () => {
      root?.removeEventListener("wheel", block);
      root?.removeEventListener("touchmove", block);
      setQ("");
      setActive(0);
      setStatus("");
      const el = returnFocus.current;
      if (el && document.contains(el) && !document.querySelector('[role="dialog"]')) el.focus({ preventScroll: true });
    };
  }, [isPaletteOpen]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // Primeiro item: só volta a lista ao topo (escrita, sem forçar layout na abertura).
    if (active === 0) {
      list.scrollTop = 0;
      return;
    }
    list.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, results]);

  // Fechada, a paleta continua montada (desde a ociosidade, ver command-palette-lazy) e
  // invisível: o primeiro estilo e layout do diálogo saem em idle, e o Ctrl+K só troca a
  // visibilidade e liga as animações (antes, ~47 ms de layout forçado na abertura).
  const open = isPaletteOpen;

  const listId = `${uid}-list`;
  const optId = (i: number) => `${uid}-opt-${i}`;
  const current = Math.min(active, Math.max(0, results.length - 1));

  const choose = (i: number) => {
    const r = results[i];
    if (!r) return;
    const keep = r.item.run();
    if (keep !== "keep") closePalette();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const n = results.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((current + 1) % Math.max(n, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((current - 1 + Math.max(n, 1)) % Math.max(n, 1));
    } else if (e.key === "Home" && e.ctrlKey) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End" && e.ctrlKey) {
      e.preventDefault();
      setActive(Math.max(0, n - 1));
    } else if (e.key === "PageDown") {
      e.preventDefault();
      setActive(Math.min(n - 1, current + 5));
    } else if (e.key === "PageUp") {
      e.preventDefault();
      setActive(Math.max(0, current - 5));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(current);
    } else if (e.key === "Tab") {
      // Foco fica no campo; Tab percorre as opções.
      e.preventDefault();
      if (n) setActive(e.shiftKey ? (current - 1 + n) % n : (current + 1) % n);
    }
  };

  const count =
    results.length === 0 ? s.resultsCount.zero : results.length === 1 ? s.resultsCount.one : fill(s.resultsCount.other, { count: results.length });

  return (
    <div
      ref={rootRef}
      inert={!open}
      aria-hidden={open ? undefined : true}
      className={`fixed inset-0 z-[70] flex items-start justify-center overscroll-contain px-3 pt-[12vh] sm:px-6 ${open ? "" : "pointer-events-none invisible"}`}
    >
      <div
        className={`absolute inset-0 bg-bg/70 ${open ? `${styles.backdrop} backdrop-blur-md` : ""}`}
        onClick={closePalette}
        aria-hidden="true"
      />
      <div
        role={open ? "dialog" : undefined}
        aria-modal={open ? "true" : undefined}
        aria-label={open ? s.dialogLabel : undefined}
        className={`${open ? styles.palette : ""} ${styles.frame} relative w-full max-w-xl`}
      >
        <div className={`${styles.inner} font-mono`}>
          <div className="relative z-[1] flex items-center gap-3 border-b border-border px-4">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" className="shrink-0 text-text-2" aria-hidden="true">
              <circle cx="7" cy="7" r="4.6" />
              <path d="m10.6 10.6 3.2 3.2" strokeLinecap="round" />
            </svg>
            <label htmlFor={`${uid}-q`} className="sr-only">
              {s.inputLabel}
            </label>
            <input
              ref={inputRef}
              id={`${uid}-q`}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={results.length ? optId(current) : undefined}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder={narrow ? s.placeholderShort : s.placeholder}
              autoComplete="off"
              spellCheck={false}
              className="h-14 min-w-0 flex-1 bg-transparent text-base text-text caret-lime outline-none placeholder:text-text-3 focus-visible:shadow-none focus-visible:outline-none"
            />
            {/* Teclado: "esc" como dica. Toque: um botão × de verdade, com nome acessível. */}
            <kbd className={`${styles.kbd} ${styles.keyOnly}`}>esc</kbd>
            <button
              type="button"
              onClick={closePalette}
              aria-label={s.closeLabel}
              className={`${styles.touchOnly} -mr-2 h-11 w-11 shrink-0 items-center justify-center rounded-sm text-text-2 hover:text-text`}
            >
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>

          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={s.dialogLabel}
            className={`${styles.output} ${styles.fadeEnd} relative z-[1] max-h-[min(55dvh,26rem)] overflow-y-auto overscroll-contain p-2 pb-6`}
          >
            {results.length === 0 ? <p className="px-3 py-6 text-center text-small text-text-3">{s.empty}</p> : null}
            {results.map(({ item, marks }, i) => {
              const header = i === 0 || results[i - 1]?.item.group !== item.group ? s.groups[item.group] : null;
              return (
                <div key={item.id} role="presentation">
                  {header ? (
                    <div aria-hidden="true" className={`label-mono px-3 pb-1 ${i === 0 ? "pt-1" : "pt-4"}`}>
                      {header}
                    </div>
                  ) : null}
                  <div
                    id={optId(i)}
                    role="option"
                    aria-selected={i === current}
                    onMouseMove={() => i !== current && setActive(i)}
                    onClick={() => choose(i)}
                    className={`${styles.option} flex cursor-pointer items-center gap-3 rounded-sm px-3 py-2.5 text-small text-text-2`}
                  >
                    <span className={`w-6 shrink-0 text-center text-[12px] ${item.tone}`} aria-hidden="true">
                      {item.glyph}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-sans">
                      <span className="sr-only">{s.groups[item.group]}: </span>
                      <Highlighted text={item.label} marks={marks} />
                      {q.trim() && marks.length === 0 ? (
                        <span className="ml-2 font-mono text-[12px] text-text-3">{s.related}</span>
                      ) : null}
                    </span>
                    {item.hint ? <span className="hidden shrink-0 text-[12px] text-text-3 sm:inline">{item.hint}</span> : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="relative z-[1] flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-4 py-2.5 text-[11px] text-text-3">
            <span className={`${styles.keyOnly} items-center gap-1.5`}>
              <kbd className={styles.kbd}>↑</kbd>
              <kbd className={styles.kbd}>↓</kbd>
              {s.hints.navigate}
            </span>
            <span className={`${styles.keyOnly} items-center gap-1.5`}>
              <kbd className={styles.kbd}>↵</kbd>
              {s.hints.select}
            </span>
            <span className={`${styles.keyOnly} items-center gap-1.5`}>
              <kbd className={styles.kbd}>esc</kbd>
              {s.hints.close}
            </span>
            <span className="ml-auto text-lime" aria-live="polite">
              {status}
            </span>
            <span className="sr-only" aria-live="polite">
              {count}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
