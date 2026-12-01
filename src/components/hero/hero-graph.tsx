"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { clearHighlight, getLastHighlight, highlightNodes, nodeId, onHighlight, setGraphVisible } from "@/lib/graph-bus";
import { graphKinds, kindColors, type GraphKind, type HeroStrings } from "@/content/hero";
import { useTerminal } from "../terminal/terminal-provider";
import type { GraphEngine } from "./graph-engine";
import { ZOOM_MAX, ZOOM_MAX_EXPLORE, ZOOM_MIN } from "./graph-engine";
import { hasWebGL, loadRecords } from "./graph-source";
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

function applyInsets(engine: GraphEngine | null, open: boolean) {
  if (!engine) return;
  const wide = window.matchMedia("(min-width: 1024px)").matches;
  engine.setInsets(
    open ? (wide ? { right: Math.min(0.5, 600 / window.innerWidth), bottom: 0 } : { right: 0, bottom: 0.55 }) : { right: 0, bottom: 0 },
  );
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
  const { runCommand, isOpen: terminalOpen } = useTerminal();
  const runRef = useRef(runCommand);
  const openRef = useRef(terminalOpen);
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

    const sync = () => engineRef.current?.setRunning(visible && !document.hidden);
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

    const apply = (e: ReturnType<typeof getLastHighlight>) => {
      clearTimeout(clearTimer);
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
      applyInsets(engine, openRef.current);
      engine.setExplore(exploreRef.current);
      engine.setMotion(!pausedRef.current);
      sync();
      const lastEvent = getLastHighlight();
      if (lastEvent) apply(lastEvent);
      old?.dispose();
    };

    let cancelUpgrade = () => {};
    let onLost: ((ev: Event) => void) | null = null;
    const cancelIdle = whenReady(mobile, async () => {
      try {
        const [records, { buildGraph }] = await Promise.all([loadRecords(), import("./graph-data")]);
        const data = buildGraph(records, { maxNodes: mobile ? 200 : undefined, maxHubs: mobile ? 5 : 8 });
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
          onNodeClick: (n: { key: string }) => runRef.current(`${strings.nodeQuery} ${n.key}`),
          onLitChange: (n: number) => setLitCount(n),
          onZoom: (l: number) => setLevel(l),
          onWheelHint: () => showNudge(),
          onWheelEngage: (on: boolean) => setEngaged(on),
          // Telas largas: a metade esquerda é do texto; a roda ali rola a página.
          wheelBlocked: (x: number) => window.innerWidth >= 1024 && x < window.innerWidth * 0.5,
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
          // no primeiro toque ou rolagem, fora da janela de carregamento.
          install(await make2d());
          if (cancelled) return;
          setReady(true);
          const events = ["pointerdown", "touchstart", "scroll"] as const;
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
          events.forEach((e) => window.addEventListener(e, upgrade, { once: true, passive: true, capture: true }));
          cancelUpgrade = () => events.forEach((e) => window.removeEventListener(e, upgrade, true));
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
      document.removeEventListener("visibilitychange", sync);
      setGraphVisible(false);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
    // As strings são estáveis por idioma; o motor monta uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gaveta aberta com nós acesos: o texto do hero recua e o grafo vira o palco.
  useEffect(() => {
    const section = wrapRef.current?.parentElement;
    if (!section) return;
    if (terminalOpen && litCount > 0) section.setAttribute("data-focus", "true");
    else section.removeAttribute("data-focus");
  }, [terminalOpen, litCount]);

  // Gaveta do terminal aberta: o foco do grafo desvia para a área livre.
  useEffect(() => {
    openRef.current = terminalOpen;
    applyInsets(engineRef.current, terminalOpen);
  }, [terminalOpen]);

  const closeExplore = useCallback(() => setExplore(false), []);

  // Modo explorar: tela cheia, rolagem da página travada, Esc fecha.
  useEffect(() => {
    exploreRef.current = explore;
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
      role={explore ? "dialog" : undefined}
      aria-modal={explore || undefined}
      aria-label={explore ? ex.title : undefined}
    >
      {/* 2D (fallback e primeira pintura no celular) e WebGL: contextos diferentes, telas diferentes. */}
      <canvas ref={canvasRef} className={styles.canvas} data-on={!engine3} aria-hidden="true" />
      <canvas ref={canvas3Ref} className={styles.canvas} data-on={engine3} aria-hidden="true" />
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
          <div className={styles.toolbar}>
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
