"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { clearHighlight, getLastHighlight, highlightNodes, nodeId, onHighlight, setGraphVisible } from "@/lib/graph-bus";
import { graphKinds, kindColors, type GraphKind, type HeroStrings } from "@/content/hero";
import { useTerminal } from "../terminal/terminal-provider";
import type { GraphEngine } from "./graph-engine";
import { ZOOM_MAX, ZOOM_MAX_EXPLORE, ZOOM_MIN } from "./graph-engine";
import { hasWebGL, loadRecords } from "./graph-source";
import { onScrollState } from "@/lib/scroll-state";
import styles from "./hero.module.css";

export type HeroGraphStrings = {
  caption: string;
  hint: string;
  hintTouch: string;
  hintShort: string;
  hintTouchShort: string;
  legendLabel: string;
  legendAction: string;
  kinds: Record<GraphKind, string>;
  kindCounts: Record<GraphKind, number>;
  nodeQuery: string;
  tooltipClick: string;
  litStatus: string;
  litClear: string;
  legendMore: string;
  legendMoreShort: string;
  legendFilter: string;
  explore: HeroStrings["explore"];
  total: number;
};

function fold(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function IconExpand() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function whenIdle(cb: () => void, timeout?: number): () => void {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(cb, timeout ? { timeout } : undefined);
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(cb, 300);
  return () => clearTimeout(id);
}

/**
 * Área livre do grafo com a gaveta do terminal aberta, como frações do canvas:
 * à esquerda da gaveta (desktop) ou acima dela (celular), abaixo do header e
 * dentro da janela. Mede a gaveta de verdade; sem ela, usa a geometria padrão.
 */
function applyInsets(engine: GraphEngine | null, open: boolean, wrap: HTMLElement | null) {
  if (!engine) return;
  if (!open || !wrap) {
    engine.setInsets({ right: 0, bottom: 0, top: 0 });
    return;
  }
  const r = wrap.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const wide = window.matchMedia("(min-width: 1024px)").matches;
  const drawer = document.querySelector<HTMLElement>("[data-terminal-drawer]")?.firstElementChild?.getBoundingClientRect();
  const head = document.querySelector("header")?.getBoundingClientRect();
  const vh = window.innerHeight;
  let freeRight = r.right;
  let freeBottom = Math.min(r.bottom, vh);
  if (wide) {
    freeRight = drawer?.width ? drawer.left - 16 : r.right - Math.min(r.width / 2, 600);
    // A barra do grafo fica no pé: o recorte aceso para 48 px acima dela (o centro sobe e
    // nenhum aceso nem etiqueta encosta na barra; a legenda some no foco, a barra continua).
    const bar = wrap.querySelector<HTMLElement>("[data-graph-bar]")?.getBoundingClientRect();
    if (bar?.height) freeBottom = Math.min(freeBottom, bar.top - 48);
  } else freeBottom = Math.min(freeBottom, drawer?.height ? drawer.top - 8 : vh * 0.45);
  const freeTop = Math.max(r.top, head ? head.bottom : r.top);
  const clamp = (v: number) => Math.max(0, Math.min(0.9, v));
  engine.setInsets({
    right: clamp((r.right - freeRight) / r.width),
    bottom: clamp((r.bottom - freeBottom) / r.height),
    top: clamp((freeTop - r.top) / r.height),
  });
}

/**
 * Quando montar o motor. Desktop: na primeira ociosidade. Celular: o índice
 * (≈170 KB) e o three.js pesam na thread principal, então espera o `load` e
 * ~4,5 s, ou a primeira interação (toque, rolagem, tecla), o que vier antes.
 */
function whenReady(mobile: boolean, cb: () => void): () => void {
  if (!mobile) return whenIdle(cb, 1200);
  let fired = false;
  let cancelIdle = () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const events = ["pointerdown", "touchstart", "scroll", "keydown"] as const;
  const fire = () => {
    if (fired) return;
    fired = true;
    cleanup();
    cb();
  };
  const afterLoad = () => {
    // Sem interação, espera a página assentar (fontes, imagens, hidratação):
    // o celular de entrada fica livre para responder ao primeiro toque.
    timer = setTimeout(() => {
      cancelIdle = whenIdle(fire);
    }, 4500);
  };
  function cleanup() {
    events.forEach((e) => window.removeEventListener(e, fire, true));
    window.removeEventListener("load", afterLoad);
  }
  events.forEach((e) => window.addEventListener(e, fire, { capture: true, passive: true, once: true }));
  if (document.readyState === "complete") afterLoad();
  else window.addEventListener("load", afterLoad, { once: true });
  return () => {
    fired = true;
    cleanup();
    clearTimeout(timer);
    cancelIdle();
  };
}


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

/**
 * Texto curto para a consulta do clique: o eco no terminal cabe numa linha e o termo
 * tem de puxar vizinhos de verdade. Rota usa o último segmento estático; fato com
 * etiqueta em caixa alta ("PAGE | /empresa/[id]/demonstracoes/[ano] | …") usa o campo
 * seguinte; fato em frase usa o trecho antes do "—". Sobrou um termo genérico? Vale o
 * caminho do arquivo. O nó clicado vai junto como `pin` e fica no topo de qualquer jeito.
 */
function clickQuery(n: { key: string; path: string }): string {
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
  if (!term || GENERIC_TERM.test(term)) term = pathTerm(n.path) || head;
  if (term.length <= 32) return term;
  let out = "";
  for (const w of term.split(/\s+/)) {
    if ((out + " " + w).trim().length > 32) break;
    out = (out + " " + w).trim();
  }
  return out || term.slice(0, 32);
}

/**
 * Grafo vivo do hero. Carrega o índice e o motor (three.js ou 2D) só depois
 * da página ficar ociosa, pausa fora da tela e escuta o graph-bus.
 */
export function HeroGraph({ strings }: { strings: HeroGraphStrings }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvas3Ref = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GraphEngine | null>(null);
  const [ready, setReady] = useState(false);
  const [engine3, setEngine3] = useState(false);
  const [litCount, setLitCount] = useState(0);
  const [activeKind, setActiveKind] = useState<GraphKind | null>(null);
  const [touch, setTouch] = useState(false);
  const [allKinds, setAllKinds] = useState(false);
  const [explore, setExplore] = useState(false);
  const [level, setLevel] = useState(1);
  const [nudge, setNudge] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [isMac, setIsMac] = useState(false);
  // Pausa do movimento automático (giro e pulsos); com movimento reduzido o grafo já é estático.
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [search, setSearch] = useState("");
  /** Primeiros resultados da busca do explorar (lista navegável) e o total. */
  const [hits, setHits] = useState<{ id: string; key: string; path: string; kind: GraphKind }[]>([]);
  const [hitTotal, setHitTotal] = useState(0);
  const [hitSel, setHitSel] = useState(-1);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const exploreRef = useRef(false);
  const nudgeRef = useRef({ count: 0, last: -Infinity, timer: 0 as unknown as ReturnType<typeof setTimeout> });
  const exploreBtnRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const { runCommand, isOpen: terminalOpen, isPaletteOpen } = useTerminal();
  // Paleta aberta: o grafo fica sob um desfoque de tela inteira; um quadro congelado é
  // idêntico ali, e o laço parado poupa o compositor de refazer o blur a cada quadro.
  const coveredRef = useRef(false);
  const syncRef = useRef<() => void>(() => {});
  const runRef = useRef(runCommand);
  const openRef = useRef(terminalOpen);
  /** Nó clicado: a vista fica nele enquanto o terminal mostra a consulta. */
  const selRef = useRef<string | null>(null);
  const selAtRef = useRef(0);
  /** Assinatura do ranking da consulta do clique (o hover nas linhas o reenvia). */
  const selIdsRef = useRef("");
  const [selected, setSelected] = useState<string | null>(null);
  /** Foco ao lado da gaveta: a metade esquerda (texto esmaecido) passa a ser do grafo. */
  const sideRef = useRef(false);
  /** O terminal fechou com nós acesos: destaque em repouso (ver GraphEngine.setQuiet). */
  const quietRef = useRef(false);
  useEffect(() => {
    runRef.current = runCommand;
  }, [runCommand]);

  // Dica discreta quando alguém rola sobre a área do grafo sem Ctrl/⌘ (no máximo 2 vezes por visita).
  function showNudge() {
    const n = nudgeRef.current;
    const now = performance.now();
    if (exploreRef.current || n.count >= 2 || now - n.last < 8000) return;
    n.count++;
    n.last = now;
    setNudge(true);
    clearTimeout(n.timer);
    n.timer = setTimeout(() => setNudge(false), 2600);
  }

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const canvas3 = canvas3Ref.current;
    const tip = tipRef.current;
    const labels = labelsRef.current;
    if (!wrap || !canvas || !canvas3 || !tip || !labels) return;
    let cancelled = false;
    let visible = true;
    let clearTimer: ReturnType<typeof setTimeout> | undefined;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = matchMedia("(pointer: coarse)").matches;
    const mobile = coarse || matchMedia("(max-width: 767px)").matches;
    queueMicrotask(() => {
      setTouch(coarse);
      setReducedMotion(reduced);
      setIsMac(/Mac|iPhone|iPad/.test(navigator.userAgent));
    });

    // Rolando a página, o grafo segura o quadro (como os vídeos e os pulsos, ver ScrollCalm) e
    // volta ~180 ms depois que ela para: a GPU fica livre para a seção que entra (r5: a entrada
    // de Trabalho, logo abaixo do hero, perdia ~1 vsync a cada 6 quadros com o WebGL rodando).
    let scrolling = false;
    const sync = () => engineRef.current?.setRunning(visible && !scrolling && !document.hidden && !coveredRef.current);
    syncRef.current = sync;
    const offScroll = onScrollState((on) => {
      scrolling = on;
      sync();
    });
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        setGraphVisible(visible);
        sync();
      },
      { threshold: 0.05 },
    );
    io.observe(wrap);
    document.addEventListener("visibilitychange", sync);

    const apply = (e: ReturnType<typeof getLastHighlight>, replay = false) => {
      clearTimeout(clearTimer);
      // Destaque novo (ou apagado): sai do repouso. Reaplicar o mesmo (troca de motor) mantém.
      if (!replay && quietRef.current) {
        quietRef.current = false;
        engineRef.current?.setQuiet?.(false);
      }
      // Destaque que não inclui o nó escolhido (outra consulta, legenda, busca): o foco passa a ser dele.
      // A consulta do próprio clique chega logo depois dele e fica com o nó, mesmo sem citá-lo.
      const sel = selRef.current;
      const sig = e ? e.ids.join("|") : "";
      if (sel && e?.source === "terminal" && !selIdsRef.current && performance.now() - selAtRef.current < 4000)
        selIdsRef.current = sig;
      if (sel && !e?.ids.includes(sel) && sig !== selIdsRef.current) {
        selRef.current = null;
        setSelected(null);
        engineRef.current?.select(null);
      }
      // A busca do modo explorar enquadra os resultados; a legenda mantém a vista.
      engineRef.current?.setLit(e?.ids ?? [], e?.weights, e?.labels, e?.source === "legend-explore");
      if (!e || (e.source !== "legend" && e.source !== "legend-explore")) setActiveKind(null);
      // Outro destaque (terminal, legenda) assumiu: a busca sai de cena.
      if (e && e.source !== "search" && e.source !== "search-pick") {
        setSearch("");
        setHits([]);
      }
      if (e?.durationMs) {
        clearTimer = setTimeout(() => {
          if (getLastHighlight() === e) clearHighlight();
        }, e.durationMs);
      }
    };
    const off = onHighlight(apply);

    const install = (engine: GraphEngine) => {
      const old = engineRef.current;
      engineRef.current = engine;
      applyInsets(engine, openRef.current, wrap);
      engine.setExplore(exploreRef.current);
      engine.setMotion(!pausedRef.current);
      engine.select(selRef.current);
      sync();
      const lastEvent = getLastHighlight();
      if (lastEvent) apply(lastEvent, true);
      engine.setQuiet?.(quietRef.current);
      old?.dispose();
    };

    let cancelUpgrade = () => {};
    let onLost: ((ev: Event) => void) | null = null;
    const cancelIdle = whenReady(mobile, async () => {
      try {
        const [records, { buildGraph }] = await Promise.all([loadRecords(), import("./graph-data")]);
        const data = buildGraph(records, { maxNodes: mobile ? 200 : undefined, maxHubs: mobile ? 5 : 8 });
        // Cede a vez entre montar o grafo e criar a cena: duas tarefas curtas em vez de uma
        // longa, e a hidratação/entrada da página respira entre elas.
        await new Promise<void>((r) => setTimeout(r, 0));
        const common = (target: HTMLCanvasElement) => ({
          canvas: target,
          container: wrap,
          tooltip: tip,
          labels,
          data,
          colors: kindColors,
          kindLabels: strings.kinds,
          tooltipClick: strings.tooltipClick,
          reduced,
          mobile,
          onNodeClick: (n: { id: string; key: string; path: string }) => {
            // A vista vai até o nó já no clique; a consulta acende o ranking quando chegar.
            selRef.current = n.id;
            selAtRef.current = performance.now();
            selIdsRef.current = "";
            setSelected(n.id);
            engineRef.current?.select(n.id);
            runRef.current(`${strings.nodeQuery} ${clickQuery(n)}`, { pin: n.id });
          },
          onLitChange: (n: number) => setLitCount(n),
          onZoom: (l: number) => setLevel(l),
          onWheelHint: () => showNudge(),
          onWheelEngage: (on: boolean) => setEngaged(on),
          // Telas largas: a metade esquerda é do texto; a roda ali rola a página
          // (menos com o foco ao lado da gaveta, quando o grafo ocupa esse lado).
          wheelBlocked: (x: number) => !sideRef.current && window.innerWidth >= 1024 && x < window.innerWidth * 0.5,
        });
        const make2d = async () => (await import("./graph-2d")).createGraph(common(canvas));
        const make3d = async () => (await import("./graph-three")).createGraph(common(canvas3));
        if (cancelled) return;
        // GPU perdeu o contexto (driver, aba em segundo plano, memória): cai para o 2D.
        onLost = (ev: Event) => {
          ev.preventDefault();
          if (cancelled) return;
          void make2d()
            .then((engine) => {
              if (cancelled) return engine.dispose();
              install(engine);
              setEngine3(false);
            })
            .catch(() => {});
        };
        canvas3.addEventListener("webglcontextlost", onLost, { once: true });
        const webgl = hasWebGL();

        if (mobile && webgl) {
          // Celular: o 2D (leve) aparece logo; o three.js (≈570 KB) só entra
          // depois do primeiro gesto, fora da janela de carregamento. Toque no
          // grafo troca na hora; rolagem espera a página parar (300 ms) e um
          // momento ocioso, para a avaliação do chunk não engasgar o gesto.
          install(await make2d());
          if (cancelled) return;
          setReady(true);
          let quiet: ReturnType<typeof setTimeout> | undefined;
          let idle = 0;
          const ric = window as unknown as {
            requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
            cancelIdleCallback?: (h: number) => void;
          };
          const soon = () => {
            clearTimeout(quiet);
            quiet = setTimeout(() => {
              if (ric.requestIdleCallback) idle = ric.requestIdleCallback(() => void upgrade(), { timeout: 2000 });
              else void upgrade();
            }, 300);
          };
          const now = () => void upgrade();
          const upgrade = async () => {
            cancelUpgrade();
            try {
              const engine = await make3d();
              if (cancelled) return engine.dispose();
              install(engine);
              setEngine3(true);
            } catch {
              /* fica no 2D */
            }
          };
          canvas.addEventListener("pointerdown", now, { once: true, passive: true });
          window.addEventListener("scroll", soon, { passive: true });
          window.addEventListener("touchstart", soon, { passive: true, capture: true });
          cancelUpgrade = () => {
            clearTimeout(quiet);
            if (idle) ric.cancelIdleCallback?.(idle);
            canvas.removeEventListener("pointerdown", now);
            window.removeEventListener("scroll", soon);
            window.removeEventListener("touchstart", soon, true);
          };
          return;
        }

        let engine: GraphEngine;
        if (webgl) {
          try {
            engine = await make3d();
            if (!cancelled) setEngine3(true);
          } catch {
            engine = await make2d();
          }
        } else engine = await make2d();
        if (cancelled) return engine.dispose();
        install(engine);
        setReady(true);
      } catch {
        // Sem grafo: o hero continua completo (texto e CTAs são do servidor).
      }
    });

    return () => {
      cancelled = true;
      cancelIdle();
      cancelUpgrade();
      if (onLost) canvas3.removeEventListener("webglcontextlost", onLost);
      clearTimeout(clearTimer);
      off();
      io.disconnect();
      offScroll();
      document.removeEventListener("visibilitychange", sync);
      setGraphVisible(false);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
    // As strings são estáveis por idioma; o motor monta uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    coveredRef.current = isPaletteOpen;
    syncRef.current();
  }, [isPaletteOpen]);

  // Gaveta aberta com nós acesos (ou um nó escolhido): o texto do hero recua e o grafo vira o palco.
  // No desktop (≥ 1024 px) a gaveta lateral cobre o fim do H1 mesmo sem nó (aberta pelo CTA
  // ou pela paleta): o texto recua sempre que ela abre. Abaixo disso a gaveta é modal.
  useEffect(() => {
    const section = wrapRef.current?.parentElement;
    if (!section) return;
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    const on = terminalOpen && (wide || litCount > 0 || selected !== null);
    sideRef.current = on;
    if (on) section.setAttribute("data-focus", "true");
    else section.removeAttribute("data-focus");
  }, [terminalOpen, litCount, selected]);

  // Gaveta do terminal aberta: o foco do grafo desvia para a área livre.
  // Fechada: o grafo solta o nó e volta ao enquadramento padrão.
  useEffect(() => {
    const wasOpen = openRef.current;
    openRef.current = terminalOpen;
    const measure = () => applyInsets(engineRef.current, openRef.current, wrapRef.current);
    // Abrindo: a primeira medida vai para o quadro seguinte. Medir aqui (efeito de um
    // evento discreto, dentro do keydown) forçava o layout da gaveta recém-montada.
    const raf = terminalOpen ? requestAnimationFrame(measure) : 0;
    if (!terminalOpen) measure();
    if (wasOpen && !terminalOpen) {
      selRef.current = null;
      queueMicrotask(() => setSelected(null));
      engineRef.current?.select(null);
      // Os acesos ficam (a pílula "Limpar destaque" segue), mas como memória discreta: o
      // hero volta limpo, sem a trilha cruzando o texto.
      if (getLastHighlight() && !exploreRef.current) {
        quietRef.current = true;
        engineRef.current?.setQuiet?.(true);
      }
    }
    if (terminalOpen && quietRef.current) {
      quietRef.current = false;
      engineRef.current?.setQuiet?.(false);
    }
    if (!terminalOpen) return;
    // A gaveta monta sob demanda e entra animada: mede de novo quando assenta.
    const timers = [250, 600].map((ms) => setTimeout(measure, ms));
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", measure);
    };
  }, [terminalOpen]);

  const closeExplore = useCallback(() => setExplore(false), []);

  // Modo explorar: tela cheia, rolagem da página travada, Esc fecha.
  useEffect(() => {
    exploreRef.current = explore;
    if (explore && quietRef.current) {
      quietRef.current = false;
      engineRef.current?.setQuiet?.(false);
    }
    const engine = engineRef.current;
    engine?.setExplore(explore);
    const section = wrapRef.current?.parentElement;
    if (!explore) {
      section?.removeAttribute("data-explore");
      engine?.resetView();
      return;
    }
    section?.setAttribute("data-explore", "true");
    // Abre sempre na visão geral, não no zoom que estava no hero.
    engine?.resetView();
    queueMicrotask(() => setNudge(false));
    const backTo = exploreBtnRef.current;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    // Toque: focar a busca abriria o teclado virtual por cima do grafo. Lá o
    // foco vai para "Fechar"; a busca fica para quando a pessoa tocar nela.
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const t = setTimeout(
      () => (coarse ? closeBtnRef.current : searchRef.current)?.focus({ preventScroll: true }),
      60,
    );
    function onKey(e: KeyboardEvent) {
      // Com o terminal aberto, teclado e Esc são dele.
      if (openRef.current) return;
      if (e.key === "Tab") {
        // Foco preso no modo explorar.
        const wrap = wrapRef.current;
        if (!wrap) return;
        const items = [...wrap.querySelectorAll<HTMLElement>("input, button:not([disabled])")].filter((el) => el.offsetParent !== null);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || !wrap.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !wrap.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
        return;
      }
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setExplore(false);
    }
    window.addEventListener("keydown", onKey, true);
    return () => {
      clearTimeout(t);
      root.style.overflow = prev;
      window.removeEventListener("keydown", onKey, true);
      backTo?.focus({ preventScroll: true });
    };
  }, [explore]);

  async function runSearch(q: string) {
    setSearch(q);
    setHitSel(-1);
    const f = fold(q.trim());
    if (f.length < 2) {
      setHits([]);
      setHitTotal(0);
      const src = getLastHighlight()?.source;
      if (src === "search" || src === "search-pick") clearHighlight();
      return;
    }
    const records = await loadRecords();
    const found = records.filter((r) => fold(`${r.key} ${r.path} ${r.symbol ?? ""}`).includes(f));
    // Chave que começa com o termo vem antes; depois, a ordem do índice.
    found.sort((a, b) => Number(!fold(a.key).startsWith(f)) - Number(!fold(b.key).startsWith(f)));
    setHits(found.slice(0, 8).map((r) => ({ id: nodeId(r), key: r.key, path: r.path, kind: r.kind as GraphKind })));
    setHitTotal(found.length);
    const ids = found.map(nodeId);
    if (ids.length === 0) {
      clearHighlight();
      return;
    }
    highlightNodes(ids, { source: "search" });
  }

  /** Leva a câmera até um resultado da busca e o destaca com o nome. */
  function pickHit(i: number) {
    const h = hits[i];
    if (!h) return;
    setHitSel(i);
    highlightNodes([h.id], { labels: [h.key], source: "search-pick" });
  }

  function onSearchKey(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (hits.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = hits.length;
      setHitSel((v) => (e.key === "ArrowDown" ? (v + 1) % n : (v - 1 + n) % n));
    } else if (e.key === "Enter") {
      e.preventDefault();
      pickHit(hitSel >= 0 ? hitSel : 0);
    }
  }

  async function toggleKind(kind: GraphKind) {
    if (activeKind === kind) {
      setActiveKind(null);
      clearHighlight();
      return;
    }
    const records = await loadRecords();
    const ids = records.filter((r) => r.kind === kind).map(nodeId);
    highlightNodes(ids, { source: explore ? "legend-explore" : "legend" });
    setActiveKind(kind);
  }

  const modKey = isMac ? "⌘" : "Ctrl";
  // Com busca ativa, o contador fica só no campo de busca.
  const searching = explore && search.trim().length >= 2;
  const ex = strings.explore;
  const zoomPct = `${Math.round(level * 100)}%`;
  const zoomMax = explore ? ZOOM_MAX_EXPLORE : ZOOM_MAX;
  const listId = "grafo-busca-resultados";

  return (
    <div
      ref={wrapRef}
      className={styles.graph}
      data-ready={ready}
      data-explore={explore || undefined}
      data-engaged={(engaged && !explore) || undefined}
      data-term={terminalOpen || undefined}
      role={explore ? "dialog" : undefined}
      aria-modal={explore || undefined}
      aria-label={explore ? ex.title : undefined}
    >
      {/* 2D (fallback e primeira pintura no celular) e WebGL: contextos diferentes, telas diferentes. */}
      <canvas ref={canvasRef} className={styles.canvas} data-on={!engine3} aria-hidden="true" />
      <canvas ref={canvas3Ref} className={styles.canvas} data-on={engine3} aria-hidden="true" />
      <div className={styles.canvasFade} aria-hidden="true" />
      <div ref={labelsRef} className={styles.labels} aria-hidden="true" />
      <div ref={tipRef} className={styles.tooltip} data-show="false" aria-hidden="true" />

      {/* Topo do modo explorar: título, busca e fechar. */}
      {explore ? (
        <div className={styles.exTop}>
          <div className={styles.exTitle}>
            <p className={styles.exName}>{ex.title}</p>
            <p className={styles.exSub}>{ex.subtitle.replace("{n}", String(strings.total))}</p>
          </div>
          <label className={styles.exSearch}>
            <span className="sr-only">{ex.searchLabel}</span>
            <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="7" cy="7" r="4.6" />
              <path d="m10.6 10.6 3.2 3.2" strokeLinecap="round" />
            </svg>
            <input
              ref={searchRef}
              type="search"
              role="combobox"
              aria-expanded={hits.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={hitSel >= 0 ? `${listId}-${hitSel}` : undefined}
              value={search}
              placeholder={ex.searchPlaceholder}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => void runSearch(e.target.value)}
              onKeyDown={onSearchKey}
            />
            {search.trim().length >= 2 ? (
              <span className={styles.exCount} aria-live="polite">
                {hitTotal > 0 ? ex.searchCount.replace("{n}", String(hitTotal)) : ex.searchNone}
              </span>
            ) : null}
          </label>
          {hits.length > 0 ? (
            <div className={styles.exResults}>
              <p className={styles.exResultsHint}>{ex.searchResults}</p>
              <ul id={listId} role="listbox" aria-label={ex.searchLabel}>
                {hits.map((h, i) => (
                  <li
                    key={h.id}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === hitSel}
                    className={styles.exHit}
                    style={{ ["--kind" as string]: kindColors[h.kind] ?? "#fff" }}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => pickHit(i)}
                  >
                    <span className={styles.exHitKind}>{strings.kinds[h.kind] ?? h.kind}</span>
                    <span className={styles.exHitKey}>{h.key}</span>
                    <span className={styles.exHitPath}>{h.path}</span>
                  </li>
                ))}
              </ul>
              {hitTotal > hits.length ? (
                <p className={styles.exResultsHint}>{ex.searchMore.replace("{n}", String(hitTotal - hits.length))}</p>
              ) : null}
            </div>
          ) : null}
          <button ref={closeBtnRef} type="button" className={`btn btn-secondary btn-sm ${styles.exClose}`} onClick={closeExplore}>
            {ex.close}
            <kbd aria-hidden="true">Esc</kbd>
          </button>
        </div>
      ) : null}

      {nudge && !explore && !engaged ? (
        <p className={styles.nudge} role="status">
          {ex.nudge.replace("{key}", modKey)}
        </p>
      ) : null}

      <div className={styles.hud}>
        {explore ? (
          <p className={styles.exHelp}>{touch ? ex.helpTouch : ex.help}</p>
        ) : (
          <p className={styles.caption}>
            <span className={styles.captionLead}>{strings.caption}</span>{" "}
            <span className={styles.captionHint}>{touch ? strings.hintTouch : strings.hint}</span>
            <span className={styles.captionHintShort}>{touch ? strings.hintTouchShort : strings.hintShort}</span>
          </p>
        )}
        <div className={styles.hudRight}>
          <div className={styles.litRow}>
            {/* Live region sempre montada: o anúncio acontece quando o texto muda. */}
            <p role="status" className={litCount > 0 && !searching ? styles.lit : styles.litIdle}>
              {litCount > 0 && !searching ? (
                <>
                  <span className={styles.litDot} aria-hidden="true" />
                  {strings.litStatus.replace("{n}", String(litCount))}
                </>
              ) : null}
            </p>
            {litCount > 0 ? (
              <button
                type="button"
                className={styles.litClear}
                onClick={() => {
                  setActiveKind(null);
                  clearHighlight();
                }}
              >
                {strings.litClear}
              </button>
            ) : explore || touch || !engaged ? null : (
              // A dica de zoom em repouso está na legenda; aqui só o estado "zoom ativo".
              <span className={styles.zoomHint} data-on="" aria-hidden="true">
                {ex.wheelActive}
              </span>
            )}
          </div>
          <div className={styles.toolbar} data-graph-bar="">
            {reducedMotion ? null : (
              <button
                type="button"
                className={`btn btn-ghost btn-sm btn-icon ${styles.zoomBtn} ${styles.pauseBtn}`}
                aria-label={ex.pauseMotion}
                title={ex.pauseMotion}
                aria-pressed={paused}
                onClick={() => {
                  const next = !paused;
                  pausedRef.current = next;
                  setPaused(next);
                  engineRef.current?.setMotion(!next);
                }}
              >
                {paused ? (
                  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                    <path d="M5 3.2v9.6L12.6 8z" fill="currentColor" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                    <path d="M5 3.5v9M11 3.5v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                )}
              </button>
            )}
            <div className={styles.zoom} role="group" aria-label={ex.zoomLevel}>
              <button
                type="button"
                className={`btn btn-ghost btn-sm btn-icon ${styles.zoomBtn}`}
                aria-label={ex.zoomOut}
                title={ex.zoomOut}
                onClick={() => engineRef.current?.zoomBy(1 / 1.35)}
                disabled={level <= ZOOM_MIN + 0.01}
              >
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M3.5 8h9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </button>
              <button
                type="button"
                className={styles.zoomLevel}
                onClick={() => engineRef.current?.resetView()}
                aria-label={`${ex.reset} (${zoomPct})`}
                title={ex.reset}
              >
                <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none" />
                </svg>
                <span className="tabular">{zoomPct}</span>
                {level >= zoomMax - 0.01 ? (
                  <span key="max" className={styles.zoomMaxed}>
                    {ex.zoomMaxed}
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                className={`btn btn-ghost btn-sm btn-icon ${styles.zoomBtn}`}
                aria-label={ex.zoomIn}
                title={ex.zoomIn}
                onClick={() => engineRef.current?.zoomBy(1.35)}
                disabled={level >= zoomMax - 0.01}
              >
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M3.5 8h9M8 3.5v9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            {explore ? null : (
              <button
                ref={exploreBtnRef}
                type="button"
                className={`btn btn-ghost btn-sm ${styles.exploreBtn}`}
                aria-label={ex.openLabel}
                onClick={() => setExplore(true)}
              >
                <IconExpand />
                {ex.open}
              </button>
            )}
            <span className={styles.toolSep} aria-hidden="true" />
            <span className={styles.legendTitle} aria-hidden="true">
              {strings.legendFilter}
            </span>
          <ul className={styles.legend} aria-label={strings.legendLabel}>
            {(allKinds || explore ? graphKinds : graphKinds.slice(0, 4)).map((k, i) => (
              <li key={k} className={i >= 3 ? styles.legendWide : undefined}>
                <button
                  type="button"
                  className={styles.legendItem}
                  aria-pressed={activeKind === k}
                  aria-label={`${strings.legendAction.replace("{kind}", strings.kinds[k])} (${strings.kindCounts[k]})`}
                  style={{ ["--kind" as string]: kindColors[k] }}
                  onClick={() => void toggleKind(k)}
                >
                  <span className={styles.legendDot} aria-hidden="true" />
                  {strings.kinds[k]}
                  <span className={styles.legendCount} aria-hidden="true">
                    {strings.kindCounts[k]}
                  </span>
                </button>
              </li>
            ))}
            {allKinds || explore ? null : (
              <li className={styles.legendWide}>
                <button
                  type="button"
                  className={styles.legendItem}
                  aria-label={strings.legendMore}
                  onClick={() => setAllKinds(true)}
                >
                  {strings.legendMoreShort.replace("{n}", String(graphKinds.length - 4))}
                </button>
              </li>
            )}
          </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
