import { Fragment } from "react";
import type { Architecture, DiagramEdge, DiagramNode } from "@/content/types";

/**
 * Diagrama de arquitetura em fios, SVG inline. Cores só por tokens CSS
 * (var(--ink), var(--annotation), var(--accent)...), então troca de tema sem
 * variante.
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
 * Tamanho: o desenho nunca é ampliado além de 1:1, para o texto renderizar
 * perto dos 12-16px do viewBox. Diagramas de 4 colunas (mais largos que a
 * coluna larga) ocupam a página inteira no desktop, margem incluída.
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
type Label = { x: number; y: number; anchor: "start" | "middle"; text: string };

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

function classify(nodes: DiagramNode[], edges: DiagramEdge[]): Spec[] {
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
    if (ik && (fanIn.get(ik) ?? 0) >= 2) return { kind: "fanIn", edge, from, to, group: ik, busX: nx(to) - BUS };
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

function route(specs: Spec[]): { points: Pt[]; label: Label | null }[] {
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
        label: text ? { x: (s.busX + xb) / 2, y: yb - 7, anchor: "middle", text } : null,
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
  default: "dg-node",
  accent: "dg-node dg-accent",
  external: "dg-node dg-external",
  planned: "dg-node dg-planned",
};

type DiagramProps = {
  architecture: Architecture;
  id: string;
  number: number;
  labels: { diagram: string; connections: string; description: string };
};

/** Acima desta largura (viewBox), o desenho ocupa a página inteira no desktop. */
const WIDE_ABOVE = 900;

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
  const specs = classify(nodes, edges);
  const paths = route(specs);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const stack = stackRows(architecture);
  // Largo: a figura vira uma linha da grade; desenho na página inteira, legenda na coluna larga.
  const wide = viewWidth > WIDE_ABOVE;
  const block = wide ? "col-full" : "";

  const titleId = `${id}-titulo`;
  const descId = `${id}-descricao`;

  return (
    <figure className={wide ? "figure row-sub gap-y-3" : "figure col-wide"} aria-labelledby={titleId}>
      {/* Desenho: tablet e desktop. Nunca ampliado além de 1:1; abaixo de ~75% rola na horizontal. */}
      <div
        className={`figure-frame diagram-frame hidden overflow-x-auto bg-surface md:block ${block}`}
        tabIndex={0}
        role="group"
        aria-labelledby={titleId}
      >
        <svg
          viewBox={`-8 -12 ${viewWidth} ${height + 24}`}
          role="img"
          aria-labelledby={`${titleId}-svg ${descId}`}
          className="diagram block h-auto w-full"
          style={{ maxWidth: viewWidth, minWidth: Math.round(viewWidth * 0.75) }}
        >
          <title id={`${titleId}-svg`}>{architecture.caption}</title>
          <desc id={descId}>{architecture.summary}</desc>
          <defs>
            <marker id={`${id}-seta`} viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
              <path d="M0 0.5 L7.5 4 L0 7.5 z" className="dg-arrow" />
            </marker>
          </defs>

          <g>
            {specs.map((s, i) => (
              <polyline
                key={`${s.edge.from}-${s.edge.to}-${i}`}
                points={(paths[i]?.points ?? []).map((pt) => pt.join(",")).join(" ")}
                className={s.edge.dashed ? "dg-edge dg-dashed" : "dg-edge"}
                markerEnd={`url(#${id}-seta)`}
              />
            ))}
          </g>

          <g>
            {nodes.map((n) => (
              <g key={n.id}>
                <rect x={nx(n)} y={ny(n)} width={NW} height={NH} rx={2} className={nodeClass[n.variant ?? "default"]} />
                <text x={nx(n) + 12} y={ny(n) + (n.sub ? 25 : 35)} className="dg-label">
                  {n.label}
                </text>
                {n.sub ? (
                  <text x={nx(n) + 12} y={ny(n) + 46} className="dg-sub">
                    {n.sub}
                  </text>
                ) : null}
              </g>
            ))}
          </g>

          <g>
            {paths.map(({ label }, i) =>
              label ? (
                <text key={i} x={label.x} y={label.y} textAnchor={label.anchor} className="dg-edge-label">
                  {label.text}
                </text>
              ) : null,
            )}
          </g>
        </svg>
      </div>

      {/* Celular: uma coluna na ordem do fluxo, com o rótulo de cada ligação na seta */}
      <div className={`diagram-stack md:hidden ${block}`}>
        <ol className="dgm-flow">
          {stack.map((row, ri) => (
            <Fragment key={ri}>
              {ri > 0 ? (
                <li aria-hidden="true" className="dgm-arrow">
                  <span className="dgm-arrow-glyph">↓</span>
                  {row.arrow.length ? <span className="dgm-arrow-label">{row.arrow.join(" · ")}</span> : null}
                </li>
              ) : null}
              <li>
                <ul className={architecture.mobileRows ? "dgm-group dgm-group-single" : "dgm-group"}>
                  {row.nodes.map((n) => (
                    <li key={n.id} className="dgm-node" data-variant={n.variant ?? "default"}>
                      {row.via.get(n.id) ? (
                        <span className="dgm-via" aria-hidden="true">
                          ↓ {row.via.get(n.id)!.join(" · ")}
                        </span>
                      ) : null}
                      <span className="dgm-label">{n.label}</span>
                      {n.sub ? <span className="dgm-sub">{n.sub}</span> : null}
                    </li>
                  ))}
                </ul>
                {row.side.length ? (
                  <ul className="dgm-side">
                    {row.side.map(({ node, to, label }) => (
                      <li key={node.id} className="dgm-node" data-variant={node.variant ?? "default"}>
                        <span className="dgm-label">{node.label}</span>
                        {node.sub ? <span className="dgm-sub">{node.sub}</span> : null}
                        <span className="dgm-via" aria-hidden="true">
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

      <figcaption className={`space-y-4 text-small text-annotation ${wide ? "col-wide" : "mt-3"}`}>
        <p id={titleId} className="max-w-measure">
          <span className="font-mono text-meta-lg uppercase tracking-label text-ink">
            {labels.diagram} {number}
          </span>
          <span aria-hidden="true"> — </span>
          {architecture.caption}
        </p>

        {architecture.legend ? (
          <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-meta-lg">
            {architecture.legend.map((item) => (
              <li key={item.variant} className="flex items-center gap-2">
                <svg width="28" height="14" viewBox="0 0 28 14" aria-hidden="true" className="diagram shrink-0">
                  <rect x="1" y="1" width="26" height="12" rx="1.5" className={nodeClass[item.variant]} />
                </svg>
                {item.label}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="md:hidden">
          <p className="label-meta">{labels.connections}</p>
          <ul className="mt-2 space-y-1">
            {specs.map((s, i) => (
              <li key={i}>
                <span className="text-ink">
                  {byId.get(s.edge.from)?.label} → {byId.get(s.edge.to)?.label}
                </span>
                {s.edge.label ? <span className="font-mono text-meta-lg"> · {s.edge.label}</span> : null}
                {s.edge.dashed ? <span aria-hidden="true"> ┄</span> : null}
              </li>
            ))}
          </ul>
        </div>

        <details className="diagram-details hidden md:block">
          <summary className="label-meta cursor-pointer">{labels.description}</summary>
          <p className="mt-2 max-w-measure text-ink">{architecture.summary}</p>
        </details>
      </figcaption>
    </figure>
  );
}
