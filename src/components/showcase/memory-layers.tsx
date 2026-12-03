"use client";

import { isScrolling, onScrollState } from "@/lib/scroll-state";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { DiagramEdge, DiagramNode } from "@/content/types";
import { usePrefersReducedMotion } from "@/components/fx";
import { AutoToggle } from "./auto-toggle";
import styles from "./memory-layers.module.css";

export type MemoryLayersStrings = {
  title: string;
  dependsOn: string;
  usedBy: string;
  files: string;
  hint: string;
  caption: string;
  pause: string;
  play: string;
};

const BW = 88;
const BH = 42;
const cx = (n: DiagramNode) => n.col * 100 + 50;
const cy = (n: DiagramNode) => n.row * 62 + 24;

/** Contagem de arquivos no rótulo ("72 · CLI, hooks, MCP" → 72). */
function fileCount(sub?: string): number | null {
  const m = sub?.match(/^(\d+)\s*·/);
  return m ? Number(m[1]) : null;
}

/** Ponto na borda da caixa de `a` na direção de `b`. */
function port(a: DiagramNode, b: DiagramNode): [number, number] {
  const dx = cx(b) - cx(a);
  const dy = cy(b) - cy(a);
  const sx = Math.abs(dx) / (BW / 2);
  const sy = Math.abs(dy) / (BH / 2);
  const s = Math.max(sx, sy) || 1;
  return [cx(a) + dx / s, cy(a) + dy / s];
}

function pathOf(a: DiagramNode, b: DiagramNode): string {
  const [x1, y1] = port(a, b);
  const [x2, y2] = port(b, a);
  const vertical = Math.abs(y2 - y1) > Math.abs(x2 - x1);
  const k = 0.5;
  const c1 = vertical ? [x1, y1 + (y2 - y1) * k] : [x1 + (x2 - x1) * k, y1];
  const c2 = vertical ? [x2, y2 - (y2 - y1) * k] : [x2 - (x2 - x1) * k, y2];
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/**
 * Grafo vivo em caixas: as camadas do motor da memória (estudo 01) ou o
 * ecossistema do time (cena 02 da home). Pulsos correm pelos fios, a peça em
 * foco acende com quem fala, e, quando o rótulo traz contagem ("79 · …"), a
 * barra mostra a contagem real de arquivos por camada.
 * A grade vem dos dados: 100 unidades por coluna e 62 por linha.
 */
export function MemoryLayers({
  nodes,
  edges,
  strings,
  tour,
}: {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  strings: MemoryLayersStrings;
  /** Ordem do passeio automático; sem ela, as peças com contagem. */
  tour?: string[];
}) {
  const reduced = usePrefersReducedMotion();
  const W = (Math.max(...nodes.map((n) => n.col)) + 1) * 100;
  const H = (Math.max(...nodes.map((n) => n.row)) + 1) * 62;
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const order = useMemo(
    () => tour?.filter((id) => byId.has(id)) ?? nodes.filter((n) => fileCount(n.sub) !== null).map((n) => n.id),
    [nodes, tour, byId],
  );
  const maxFiles = useMemo(() => Math.max(...nodes.map((n) => fileCount(n.sub) ?? 0), 1), [nodes]);
  const [active, setActive] = useState<string>(order[0] ?? nodes[0].id);
  const [touched, setTouched] = useState(false);
  const [paused, setPaused] = useState(false);
  /** O passeio dá uma volta só pelas camadas e para. */
  const [finished, setFinished] = useState(false);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Os pulsos são SMIL (animateMotion): rodam para sempre, mesmo fora da tela,
  // e cada quadro invalida o layout do SVG. Pausa o relógio do SVG fora da vista.
  const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof IntersectionObserver === "undefined") return;
    svg.pauseAnimations();
    // Também seguram durante a rolagem da página (como as animações CSS em ScrollCalm): SMIL
    // roda no main thread, e cada quadro dele na entrada de Trabalho disputava o vsync (r5).
    let seen = false;
    let scrolling = isScrolling();
    const sync = () => {
      if (seen && !scrolling) svg.unpauseAnimations();
      else svg.pauseAnimations();
    };
    const io = new IntersectionObserver(([e]) => {
      seen = !!e?.isIntersecting;
      sync();
    });
    io.observe(svg);
    const off = onScrollState((on) => {
      scrolling = on;
      sync();
    });
    return () => {
      io.disconnect();
      off();
    };
  }, []);

  // Passeio automático: uma volta pelas camadas, até alguém interagir ou pausar.
  const touring = !reduced && !touched && !paused && !finished && inView && order.length > 1;
  useEffect(() => {
    if (!touring) return;
    const t = setInterval(() => {
      // Rolando: o passo espera (a troca de destaque repinta bordas e sombras das peças).
      if (isScrolling()) return;
      setActive((a) => {
        const next = (order.indexOf(a) + 1) % order.length;
        if (next === 0) {
          setFinished(true);
          return a;
        }
        return order[next] ?? order[0];
      });
    }, 2600);
    return () => clearInterval(t);
  }, [touring, order]);
  const canTour = !reduced && !touched && !finished && order.length > 1;

  const node = byId.get(active) ?? nodes[0];
  const deps = edges.filter((e) => e.from === active).map((e) => byId.get(e.to)?.label ?? e.to);
  const users = edges.filter((e) => e.to === active).map((e) => byId.get(e.from)?.label ?? e.from);
  const related = new Set([active, ...edges.filter((e) => e.from === active).map((e) => e.to), ...edges.filter((e) => e.to === active).map((e) => e.from)]);

  const pick = (id: string) => {
    setTouched(true);
    setActive(id);
  };

  return (
    <figure ref={rootRef} className={styles.root}>
      <div className={styles.frame}>
        <div className={styles.titleRow}>
          <p className={styles.title}>
            <span className={styles.titleDot} aria-hidden="true" />
            {strings.title}
          </p>
          {canTour ? (
            <AutoToggle paused={paused} pauseLabel={strings.pause} playLabel={strings.play} onClick={() => setPaused((p) => !p)} />
          ) : null}
        </div>

        <div className={styles.canvas} style={{ aspectRatio: `${W} / ${H}` }}>
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className={styles.svg} aria-hidden="true">
            <defs>
              <marker id="ml-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M0 0 8 4 0 8z" fill="currentColor" />
              </marker>
            </defs>
            {edges.map((e) => {
              const a = byId.get(e.from);
              const b = byId.get(e.to);
              if (!a || !b) return null;
              const d = pathOf(a, b);
              const on = e.from === active || e.to === active;
              const dir = e.from === active ? "out" : e.to === active ? "in" : undefined;
              return (
                <g key={`${e.from}-${e.to}`} className={styles.edge} data-on={on || undefined} data-dir={dir} data-dashed={e.dashed || undefined}>
                  <path d={d} markerEnd="url(#ml-arrow)" />
                  {!reduced && !e.dashed ? (
                    <circle r="1.9" className={styles.pulse}>
                      <animateMotion dur={on ? "1.4s" : "3.2s"} repeatCount="indefinite" path={d} />
                    </circle>
                  ) : null}
                </g>
              );
            })}
          </svg>

          {nodes.map((n) => {
            const files = fileCount(n.sub);
            const style = {
              left: `${((cx(n) - BW / 2) / W) * 100}%`,
              top: `${((cy(n) - BH / 2) / H) * 100}%`,
              width: `${(BW / W) * 100}%`,
              height: `${(BH / H) * 100}%`,
              "--fill": files ? files / maxFiles : 0,
            } as CSSProperties;
            return (
              <button
                key={n.id}
                type="button"
                className={styles.node}
                style={style}
                data-variant={n.variant ?? "default"}
                data-active={n.id === active || undefined}
                data-dim={!related.has(n.id) || undefined}
                aria-pressed={n.id === active}
                onMouseEnter={() => pick(n.id)}
                onFocus={() => pick(n.id)}
                onClick={() => pick(n.id)}
              >
                <span className={styles.label}>{n.label}</span>
                {n.sub ? <span className={styles.sub}>{files ? n.sub.replace(/^\d+\s*·\s*/, "") : n.sub}</span> : null}
                {files ? (
                  <span className={styles.bar} aria-hidden="true">
                    <span />
                  </span>
                ) : null}
                {files ? <span className={styles.count}>{files}</span> : null}
              </button>
            );
          })}
        </div>

        {/* Lista legível no celular (o desenho fica pequeno demais). */}
        <ol className={styles.list}>
          {nodes.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                className={styles.listItem}
                data-variant={n.variant ?? "default"}
                aria-pressed={n.id === active}
                onClick={() => pick(n.id)}
              >
                <span className={styles.label}>{n.label}</span>
                <span className={styles.sub}>{n.sub}</span>
              </button>
            </li>
          ))}
        </ol>

        <div className={styles.detail} aria-live={touched ? "polite" : "off"}>
          <p className={styles.detailHead}>
            <span className={styles.detailName}>{node.label}</span>
            {fileCount(node.sub) ? (
              <span className={styles.detailFiles}>
                {fileCount(node.sub)} {strings.files}
              </span>
            ) : node.sub ? (
              <span className={styles.detailFiles}>{node.sub}</span>
            ) : null}
          </p>
          <dl className={styles.rels}>
            {/* Linha vazia some (um "—" solitário parecia dado faltando). */}
            {deps.length ? (
              <div data-rel="deps">
                <dt>{strings.dependsOn}</dt>
                <dd>{deps.join(", ")}</dd>
              </div>
            ) : null}
            {users.length ? (
              <div data-rel="users">
                <dt>{strings.usedBy}</dt>
                <dd>{users.join(", ")}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </div>
      <figcaption className={styles.caption}>
        {strings.caption} <span className={styles.hint}>{strings.hint}</span>
      </figcaption>
    </figure>
  );
}
