"use client";

import { useEffect, useRef, useState } from "react";
import { clearHighlight, getLastHighlight, highlightNodes, nodeId, onHighlight, setGraphVisible } from "@/lib/graph-bus";
import { graphKinds, kindColors, type GraphKind } from "@/content/hero";
import { useTerminal } from "../terminal/terminal-provider";
import type { GraphEngine } from "./graph-engine";
import { hasWebGL, loadRecords } from "./graph-source";
import styles from "./hero.module.css";

export type HeroGraphStrings = {
  caption: string;
  hint: string;
  hintTouch: string;
  legendLabel: string;
  legendAction: string;
  kinds: Record<GraphKind, string>;
  kindCounts: Record<GraphKind, number>;
  nodeQuery: string;
  tooltipClick: string;
  litStatus: string;
  litClear: string;
  legendMore: string;
};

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
 * (≈170 KB) e o three.js pesam na thread principal, então espera o `load` e um
 * respiro, ou a primeira interação (toque, rolagem, tecla), o que vier antes.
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
    timer = setTimeout(() => {
      cancelIdle = whenIdle(fire);
    }, 1800);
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
  const { runCommand, isOpen: terminalOpen } = useTerminal();
  const runRef = useRef(runCommand);
  const openRef = useRef(terminalOpen);
  useEffect(() => {
    runRef.current = runCommand;
  }, [runCommand]);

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
    queueMicrotask(() => setTouch(coarse));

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
      engineRef.current?.setLit(e?.ids ?? [], e?.weights, e?.labels);
      if (!e || e.source !== "legend") setActiveKind(null);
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
      sync();
      const lastEvent = getLastHighlight();
      if (lastEvent) apply(lastEvent);
      old?.dispose();
    };

    let cancelUpgrade = () => {};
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
        });
        const make2d = async () => (await import("./graph-2d")).createGraph(common(canvas));
        const make3d = async () => (await import("./graph-three")).createGraph(common(canvas3));
        if (cancelled) return;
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

  async function toggleKind(kind: GraphKind) {
    if (activeKind === kind) {
      setActiveKind(null);
      clearHighlight();
      return;
    }
    const records = await loadRecords();
    const ids = records.filter((r) => r.kind === kind).map(nodeId);
    highlightNodes(ids, { source: "legend" });
    setActiveKind(kind);
  }

  return (
    <div ref={wrapRef} className={styles.graph} data-ready={ready}>
      {/* 2D (fallback e primeira pintura no celular) e WebGL: contextos diferentes, telas diferentes. */}
      <canvas ref={canvasRef} className={styles.canvas} data-on={!engine3} aria-hidden="true" />
      <canvas ref={canvas3Ref} className={styles.canvas} data-on={engine3} aria-hidden="true" />
      <div ref={labelsRef} className={styles.labels} aria-hidden="true" />
      <div ref={tipRef} className={styles.tooltip} data-show="false" aria-hidden="true" />

      <div className={styles.hud}>
        <p className={styles.caption}>
          <span>{strings.caption}</span>
          <span className={styles.hint}>{touch ? strings.hintTouch : strings.hint}</span>
        </p>
        <div className={styles.hudRight}>
          <div className={styles.litRow}>
            {/* Live region sempre montada: o anúncio acontece quando o texto muda. */}
            <p role="status" className={litCount > 0 ? styles.lit : styles.litIdle}>
              {litCount > 0 ? (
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
            ) : null}
          </div>
          <ul className={styles.legend} aria-label={strings.legendLabel}>
            {(allKinds ? graphKinds : graphKinds.slice(0, 4)).map((k, i) => (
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
            {allKinds ? null : (
              <li className={styles.legendWide}>
                <button
                  type="button"
                  className={styles.legendItem}
                  aria-label={strings.legendMore}
                  onClick={() => setAllKinds(true)}
                >
                  +{graphKinds.length - 4}
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
