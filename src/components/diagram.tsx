import { Fragment } from "react";
import type { Architecture, DiagramEdge, DiagramNode } from "@/content/types";
import styles from "./diagram.module.css";

/**
 * Diagrama de arquitetura em fios de neon, SVG inline. Cores só por tokens CSS
 * (diagram.module.css). Cada ligação tem um pulso que percorre o fio (CSS,
 * parado com movimento reduzido).
 *
 * Roteamento ortogonal por corredores livres da grade:
 * - mesma linha: reta horizontal; mesma coluna: reta vertical;
 * - várias origens da mesma coluna para um destino: barramento único que entra
 *   no destino com uma só seta (fan-in); o inverso vale para uma origem com
 *   vários destinos (fan-out);
 * - o resto: cotovelo pelo corredor entre colunas, com 14px entre ligações que
 *   dividem o mesmo corredor.
 * Os rótulos ficam no meio do trecho horizontal (ou ao lado do vertical) de
 * cada ligação, com halo da cor da superfície, nunca em cima de uma caixa.
 *
 * Tamanho: o desenho nunca é ampliado além de 1:1 nem reduzido abaixo de 92%,
 * para o texto renderizar com pelo menos 12px; sem espaço, o quadro rola.
 *
 * No celular (< 48rem) o SVG sai e entra uma coluna de blocos na ordem do
 * fluxo, com o rótulo de cada ligação na seta, e a lista de ligações por extenso.
 */

const NW = 210; // largura da caixa
const NH = 60; // altura da caixa
const GX = 120; // corredor entre colunas
const GY = 48; // corredor entre linhas
const PX = NW + GX;
const PY = NH + GY;
const STEP = 14; // distância mínima entre ligações paralelas
const BUS = 20; // distância do barramento até a caixa

type Side = "left" | "right" | "top" | "bottom";
type Pt = [number, number];
type Label = { x: number; y: number; anchor: "start" | "middle" | "end"; text: string };

type Spec =
  | { kind: "h"; edge: DiagramEdge; from: DiagramNode; to: DiagramNode }
  | { kind: "v"; edge: DiagramEdge; from: DiagramNode; to: DiagramNode }
  | { kind: "elbow"; edge: DiagramEdge; from: DiagramNode; to: DiagramNode; lane: string; laneX: number }
  | { kind: "fanIn"; edge: DiagramEdge; from: DiagramNode; to: DiagramNode; group: string; busX: number }
  | { kind: "fanOut"; edge: DiagramEdge; from: DiagramNode; to: DiagramNode; group: string; busX: number };

const nx = (n: DiagramNode) => n.col * PX;
const ny = (n: DiagramNode) => n.row * PY;
const cx = (n: DiagramNode) => nx(n) + NW / 2;
const cy = (n: DiagramNode) => ny(n) + NH / 2;
const sideX = (n: DiagramNode, s: Side) => (s === "left" ? nx(n) : nx(n) + NW);
const sideY = (n: DiagramNode, s: Side) => (s === "top" ? ny(n) : ny(n) + NH);

function classify(nodes: DiagramNode[], edges: DiagramEdge[], lanesOnly = false): Spec[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const pairs = edges
    .map((edge) => ({ edge, from: byId.get(edge.from), to: byId.get(edge.to) }))
    .filter((p): p is { edge: DiagramEdge; from: DiagramNode; to: DiagramNode } => Boolean(p.from && p.to));

  // Barramentos só entre colunas vizinhas, da esquerda para a direita.
  type Pair = (typeof pairs)[number];
  const adjacent = (p: Pair) => p.to.col - p.from.col === 1;
  const inKey = (p: Pair) => (adjacent(p) ? `${p.to.id}<${p.from.col}` : null);
  const outKey = (p: Pair) => (adjacent(p) ? `${p.from.id}>${p.to.col}` : null);
  const tally = (key: (p: Pair) => string | null) => {
    const m = new Map<string, number>();
    pairs.forEach((p) => {
      const k = key(p);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    });
    return m;
  };
  const fanIn = tally(inKey);
  const fanOut = tally(outKey);

  return pairs.map((p): Spec => {
    const { edge, from, to } = p;
    const ik = inKey(p);
    const ok = outKey(p);
    if (!lanesOnly && ik && (fanIn.get(ik) ?? 0) >= 2) return { kind: "fanIn", edge, from, to, group: ik, busX: nx(to) - BUS };
    if (ok && (fanOut.get(ok) ?? 0) >= 2) return { kind: "fanOut", edge, from, to, group: ok, busX: nx(from) + NW + BUS };
    if (from.row === to.row) return { kind: "h", edge, from, to };
    if (from.col === to.col) return { kind: "v", edge, from, to };
    const right = to.col > from.col;
    const lane = right ? from.col : from.col - 1;
    return { kind: "elbow", edge, from, to, lane: `x${lane}`, laneX: (lane + 1) * PX - GX / 2 };
  });
}

/** Espalha quem divide o mesmo lado de caixa ou o mesmo corredor. */
class Slots {
  private map = new Map<string, string[]>();
  claim(key: string, id: string) {
    const list = this.map.get(key) ?? [];
    if (!list.includes(id)) list.push(id);
    this.map.set(key, list);
  }
  offset(key: string, id: string): number {
    const list = this.map.get(key) ?? [id];
    const i = Math.max(0, list.indexOf(id));
    return (i - (list.length - 1) / 2) * STEP;
  }
}

function sidesOf(s: Spec): { a: Side; b: Side } {
  if (s.kind === "v") return s.to.row > s.from.row ? { a: "bottom", b: "top" } : { a: "top", b: "bottom" };
  return s.to.col > s.from.col ? { a: "right", b: "left" } : { a: "left", b: "right" };
}

function route(specs: Spec[], lanesOnly = false): { points: Pt[]; label: Label | null }[] {
  const sides = new Slots();
  const lanes = new Slots();
  const ids = specs.map((s, i) => {
    const { a, b } = sidesOf(s);
    const own = `e${i}`;
    const fromId = s.kind === "fanOut" ? `bus:${s.group}` : own;
    const toId = s.kind === "fanIn" ? `bus:${s.group}` : own;
    sides.claim(`${s.from.id}:${a}`, fromId);
    sides.claim(`${s.to.id}:${b}`, toId);
    if (s.kind === "elbow") lanes.claim(s.lane, own);
    return { a, b, own, fromId, toId };
  });

  return specs.map((s, i) => {
    const { a, b, own, fromId, toId } = ids[i]!;
    const text = s.edge.label;
    const offA = sides.offset(`${s.from.id}:${a}`, fromId);
    const offB = sides.offset(`${s.to.id}:${b}`, toId);

    if (s.kind === "v") {
      const x = cx(s.to) + offB;
      const y1 = sideY(s.from, a);
      const y2 = sideY(s.to, b);
      return {
        points: [[x, y1], [x, y2]],
        label: text ? { x: x + 7, y: (y1 + y2) / 2 + 4, anchor: "start", text } : null,
      };
    }

    const ya = cy(s.from) + offA;
    const yb = cy(s.to) + offB;
    const xa = sideX(s.from, a);
    const xb = sideX(s.to, b);

    if (s.kind === "h") {
      if (lanesOnly) {
        // Reta na altura da vaga de saída (não cruza quem sai do mesmo lado) e
        // rótulo logo abaixo dela, colado à origem: longe dos corredores das
        // ligações que atravessam o vão entre as colunas.
        const right = xb > xa;
        return {
          points: [[xa, ya], [xb, ya]],
          label: text ? { x: right ? xa + 10 : xa - 10, y: ya + 17, anchor: right ? "start" : "end", text } : null,
        };
      }
      return {
        points: [[xa, yb], [xb, yb]],
        label: text ? { x: (xa + xb) / 2, y: yb - 7, anchor: "middle", text } : null,
      };
    }

    // Barramentos: o rótulo vai no meio do trecho próprio da ligação (antes do
    // barramento no fan-in, depois dele no fan-out), longe das caixas.
    if (s.kind === "fanIn") {
      return {
        points: [[xa, ya], [s.busX, ya], [s.busX, yb], [xb, yb]],
        label: text ? { x: (xa + s.busX) / 2, y: ya - 7, anchor: "middle", text } : null,
      };
    }

    if (s.kind === "fanOut") {
      return {
        points: [[xa, ya], [s.busX, ya], [s.busX, yb], [xb, yb]],
        // Com corredores próprios, o rótulo encosta no destino: o meio do
        // trecho pode ser cruzado por outra ligação que sobe pelo vão.
        label: text
          ? lanesOnly
            ? { x: xb - 10, y: yb - 7, anchor: "end", text }
            : { x: (s.busX + xb) / 2, y: yb - 7, anchor: "middle", text }
          : null,
      };
    }

    const x = s.laneX + lanes.offset(s.lane, own);
    return {
      points: [[xa, ya], [x, ya], [x, yb], [xb, yb]],
      label: text ? { x: x + 7, y: (ya + yb) / 2 + 4, anchor: "start", text } : null,
    };
  });
}

const nodeClass: Record<NonNullable<DiagramNode["variant"]>, string> = {
  default: styles.node!,
  accent: `${styles.node} ${styles.accent}`,
  external: `${styles.node} ${styles.external}`,
  planned: `${styles.node} ${styles.planned}`,
};

type DiagramProps = {
  architecture: Architecture;
  id: string;
  number: number;
  labels: { diagram: string; connections: string; description: string };
};

type StackRow = {
  nodes: DiagramNode[];
  /** Rótulos das ligações que chegam a esta linha vindas da anterior. */
  arrow: string[];
  /** Rótulo de entrada por nó, quando a linha tem mais de um nó. */
  via: Map<string, string[]>;
  /** Nós fora do fluxo principal que alimentam esta linha (ramo lateral). */
  side: { node: DiagramNode; to: DiagramNode; label?: string }[];
};

/**
 * Coluna única do celular. As linhas vêm de `mobileRows` (ordem do fluxo) ou,
 * sem ela, da grade (por coluna ou por linha). Cada seta leva os rótulos das
 * ligações entre uma linha e a seguinte; nós fora das linhas viram ramo lateral
 * junto do nó que alimentam.
 */
function stackRows(architecture: Architecture): StackRow[] {
  const { nodes, edges } = architecture;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let rows: DiagramNode[][];
  if (architecture.mobileRows) {
    rows = architecture.mobileRows.map((r) => r.map((nid) => byId.get(nid)).filter((n): n is DiagramNode => Boolean(n)));
  } else {
    const key = (n: DiagramNode) => (architecture.mobileFlow === "col" ? n.col : n.row);
    const order = (n: DiagramNode) => (architecture.mobileFlow === "col" ? n.row : n.col);
    rows = [...new Set(nodes.map(key))]
      .sort((x, y) => x - y)
      .map((g) => nodes.filter((n) => key(n) === g).sort((x, y) => order(x) - order(y)));
  }
  const main = new Set(rows.flat().map((n) => n.id));
  const placed = new Set<string>();

  return rows.map((row, i) => {
    const prev = new Set((rows[i - 1] ?? []).map((n) => n.id));
    const here = new Set(row.map((n) => n.id));
    const incoming = edges.filter((e) => prev.has(e.from) && here.has(e.to) && e.label);
    const via = new Map<string, string[]>();
    let arrow: string[] = [];
    if (row.length > 1) {
      incoming.forEach((e) => via.set(e.to, [...new Set([...(via.get(e.to) ?? []), e.label!])]));
    } else {
      arrow = [...new Set(incoming.map((e) => e.label!))];
    }

    // Ramo lateral: quem não está no fluxo e liga a esta linha, e quem liga a esse.
    const side: StackRow["side"] = [];
    const targets = [...here];
    while (targets.length) {
      const target = targets.shift()!;
      edges
        .filter((e) => e.to === target && !main.has(e.from) && !placed.has(e.from))
        .forEach((e) => {
          const node = byId.get(e.from);
          const to = byId.get(e.to);
          if (!node || !to) return;
          placed.add(node.id);
          side.push({ node, to, label: e.label });
          targets.push(node.id);
        });
    }
    return { nodes: row, arrow, via, side };
  });
}

export function Diagram({ architecture, id, number, labels }: DiagramProps) {
  const { nodes, edges } = architecture;
  const cols = Math.max(...nodes.map((n) => n.col)) + 1;
  const rows = Math.max(...nodes.map((n) => n.row));
  const width = cols * PX - GX;
  const height = rows * PY + NH;
  const viewWidth = width + 16;
  const lanesOnly = architecture.routing === "lanes";
  const specs = classify(nodes, edges, lanesOnly);
  const paths = route(specs, lanesOnly);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const stack = stackRows(architecture);

  const titleId = `${id}-titulo`;
  const descId = `${id}-descricao`;

  return (
    <figure aria-labelledby={titleId}>
      {/* Desenho: tablet e desktop. */}
      <div className={`${styles.frame} hidden md:block`} tabIndex={0} role="group" aria-labelledby={titleId}>
        {/* Duas camadas com o mesmo viewBox: embaixo os fios e os pulsos (só polylines), em
            cima as caixas e os rótulos. O pulso anima stroke-dashoffset, e cada passo dele
            invalidava o layout do SVG inteiro, com todo o texto junto; separados, o passo só
            mexe na camada sem texto. */}
        <div className={styles.layers} style={{ maxWidth: viewWidth, minWidth: Math.round(viewWidth * 0.82) }}>
        <svg viewBox={`-8 -12 ${viewWidth} ${height + 24}`} aria-hidden="true" className={styles.svg}>
          <defs>
            <marker id={`${id}-seta`} viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0.5 L7.5 4 L0 7.5 z" className={styles.arrow} />
            </marker>
          </defs>

          <g>
            {specs.map((s, i) => {
              const pts = (paths[i]?.points ?? []).map((pt) => pt.join(",")).join(" ");
              return (
                <g key={`${s.edge.from}-${s.edge.to}-${i}`}>
                  <polyline points={pts} className={s.edge.dashed ? `${styles.edge} ${styles.dashed}` : styles.edge} markerEnd={`url(#${id}-seta)`} />
                  {/* Halo do pulso: um traço largo e translúcido com o mesmo ritmo, no
                      lugar do drop-shadow duplo (filtro re-rasterizado a cada quadro). */}
                  {[styles.pulseHaloWide, styles.pulseHalo].map((halo) => (
                    <polyline
                      key={halo}
                      points={pts}
                      pathLength={100}
                      aria-hidden="true"
                      className={s.edge.dashed ? `${styles.pulse} ${halo} ${styles.pulseDashed}` : `${styles.pulse} ${halo}`}
                      style={{ animationDelay: `${-((i * 0.53) % 2.8).toFixed(2)}s` }}
                    />
                  ))}
                  <polyline
                    points={pts}
                    pathLength={100}
                    aria-hidden="true"
                    className={s.edge.dashed ? `${styles.pulse} ${styles.pulseDashed}` : styles.pulse}
                    style={{ animationDelay: `${-((i * 0.53) % 2.8).toFixed(2)}s` }}
                  />
                </g>
              );
            })}
          </g>

        </svg>
        <svg
          viewBox={`-8 -12 ${viewWidth} ${height + 24}`}
          role="img"
          aria-labelledby={`${titleId}-svg ${descId}`}
          className={`${styles.svg} ${styles.top}`}
        >
          <title id={`${titleId}-svg`}>{architecture.caption}</title>
          <desc id={descId}>{architecture.summary}</desc>
          <g>
            {nodes.map((n) => (
              <g key={n.id} className={nodeClass[n.variant ?? "default"]}>
                <rect x={nx(n)} y={ny(n)} width={NW} height={NH} rx={10} className={styles.box} />
                <circle cx={nx(n) + NW - 14} cy={ny(n) + 14} r={3} className={styles.dot} />
                <text
                  x={nx(n) + 14}
                  y={ny(n) + (n.sub ? 26 : 35)}
                  // Rótulo longo ("Gateway do WhatsApp") encostava no ponto de status: corpo menor.
                  className={n.label.length >= 19 ? `${styles.label} ${styles.labelTight}` : styles.label}
                >
                  {n.label}
                </text>
                {n.sub ? (
                  <text x={nx(n) + 14} y={ny(n) + 45} className={styles.sub}>
                    {n.sub}
                  </text>
                ) : null}
              </g>
            ))}
          </g>

          <g>
            {paths.map(({ label }, i) =>
              label ? (
                <text key={i} x={label.x} y={label.y} textAnchor={label.anchor} className={styles.edgeLabel}>
                  {label.text}
                </text>
              ) : null,
            )}
          </g>
        </svg>
        </div>
      </div>

      {/* Celular: uma coluna na ordem do fluxo, com o rótulo de cada ligação na seta */}
      <div className="rounded-panel border border-border bg-bg-2 p-4 md:hidden">
        <ol className={styles.flow}>
          {stack.map((row, ri) => (
            <Fragment key={ri}>
              {ri > 0 ? (
                <li aria-hidden="true" className={styles.flowArrow}>
                  {row.arrow.length ? <span className={styles.flowArrowLabel}>{row.arrow.join(" · ")}</span> : null}
                </li>
              ) : null}
              <li>
                <ul className={architecture.mobileRows ? `${styles.group} ${styles.groupSingle}` : styles.group}>
                  {row.nodes.map((n) => (
                    <li key={n.id} className={styles.mnode} data-variant={n.variant ?? "default"}>
                      {row.via.get(n.id) ? (
                        <span className={styles.mvia} aria-hidden="true">
                          ↓ {row.via.get(n.id)!.join(" · ")}
                        </span>
                      ) : null}
                      <span className={styles.mlabel}>{n.label}</span>
                      {n.sub ? <span className={styles.msub}>{n.sub}</span> : null}
                    </li>
                  ))}
                </ul>
                {row.side.length ? (
                  <ul className={styles.side}>
                    {row.side.map(({ node, to, label }) => (
                      <li key={node.id} className={styles.mnode} data-variant={node.variant ?? "default"}>
                        <span className={styles.mlabel}>{node.label}</span>
                        {node.sub ? <span className={styles.msub}>{node.sub}</span> : null}
                        <span className={styles.mvia} aria-hidden="true">
                          → {to.label}
                          {label ? ` · ${label}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            </Fragment>
          ))}
        </ol>
      </div>

      <figcaption className="mt-5 space-y-4 text-small text-text-2">
        <p id={titleId} className="max-w-measure">
          <span className="font-mono text-label tracking-[0.08em] text-cyan uppercase">
            {labels.diagram} {number}
          </span>
          <span aria-hidden="true" className="text-text-3">
            {" // "}
          </span>
          {architecture.mobileCaption ? (
            <>
              <span className="hidden md:inline">{architecture.caption}</span>
              <span className="md:hidden">{architecture.mobileCaption}</span>
            </>
          ) : (
            architecture.caption
          )}
        </p>

        {architecture.legend ? (
          <ul className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-label text-text-2">
            {architecture.legend.map((item) => (
              <li key={item.variant} className="flex items-center gap-2">
                <svg width="30" height="16" viewBox="0 0 30 16" aria-hidden="true" className={`shrink-0 ${styles.legendSwatch}`}>
                  <g className={nodeClass[item.variant]}>
                    <rect x="1" y="1" width="28" height="14" rx="4" className={styles.box} />
                  </g>
                </svg>
                {item.label}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="md:hidden">
          <p className="label-mono">{labels.connections}</p>
          <ul className="mt-2 space-y-1.5">
            {specs.map((s, i) => (
              <li key={i}>
                <span className="text-text">
                  {byId.get(s.edge.from)?.label} <span className="text-cyan">→</span> {byId.get(s.edge.to)?.label}
                </span>
                {s.edge.label ? <span className="font-mono text-label text-text-3"> · {s.edge.label}</span> : null}
                {s.edge.dashed ? <span aria-hidden="true" className="text-magenta"> ┄</span> : null}
              </li>
            ))}
          </ul>
        </div>

        <details className="group hidden md:block">
          <summary className="label-mono cursor-pointer transition-colors hover:text-cyan">{labels.description}</summary>
          <p className="mt-2 max-w-measure text-text-2">{architecture.summary}</p>
        </details>
      </figcaption>
    </figure>
  );
}
