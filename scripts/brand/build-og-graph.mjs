#!/usr/bin/env node
/**
 * Silhueta do grafo real para as imagens OG (src/lib/og-graph.json): o mesmo buildGraph do
 * hero (src/components/hero/graph-data.ts) sobre o índice real, projetado em 2D com a mesma
 * vista inicial, reduzido a ~220 nós e às arestas entre eles. O Satori desenha isso como
 * SVG no build; o JSON evita refazer o layout a cada imagem.
 *
 * Uso: node --experimental-strip-types scripts/brand/build-og-graph.mjs
 */
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const root = new URL("../../", import.meta.url).pathname;
// graph-data.ts usa aliases "@/": copia para uma pasta temporária com os dois imports inline.
let src = readFileSync(join(root, "src/components/hero/graph-data.ts"), "utf8");
const kinds = readFileSync(join(root, "src/content/hero.ts"), "utf8").match(/export const graphKinds[^;]+;/)[0];
src = src
  .replace(/^import type .*$/m, "type MapRecord = any;")
  .replace(/^import \{ nodeId \}.*$/m, "const nodeId = (r: any) => `${r.kind}:${r.path}:${r.key}`;")
  .replace(/^import \{ graphKinds.*$/m, "type GraphKind = string;\n" + kinds.replace(": GraphKind[]", ": string[]"));
const dir = mkdtempSync(join(tmpdir(), "og-graph-"));
writeFileSync(join(dir, "graph-data.ts"), src);
const { buildGraph } = await import(join(dir, "graph-data.ts"));
rmSync(dir, { recursive: true });

const records = JSON.parse(readFileSync(join(root, "src/content/map/index.json"), "utf8"));
const g = buildGraph(records);

// Vista: leve giro em Y e X (como o hero em repouso) e projeção em perspectiva.
const ay = -0.5, ax = 0.22, cam = 26;
const proj = g.nodes.map((n) => {
  const x1 = n.x * Math.cos(ay) + n.z * Math.sin(ay);
  const z1 = -n.x * Math.sin(ay) + n.z * Math.cos(ay);
  const y1 = n.y * Math.cos(ax) - z1 * Math.sin(ax);
  const z2 = n.y * Math.sin(ax) + z1 * Math.cos(ax);
  const k = cam / (cam - z2);
  return { x: x1 * k, y: -y1 * k, depth: z2, n };
});

// Amostra estável: todos os hubs e tipos pequenos; os símbolos afinados.
const keep = new Set();
proj.forEach((p, i) => {
  const h = [...p.n.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  if (p.n.hub || p.n.kind !== "symbols" || h % 100 < 22) keep.add(i);
});
// Enquadra pelo miolo (percentis 3–97): os poucos nós soltos não encolhem a silhueta.
const q = (arr, t) => [...arr].sort((a, b) => a - b)[Math.floor(t * (arr.length - 1))];
const all = [...keep];
const xs = all.map((i) => proj[i].x), ys = all.map((i) => proj[i].y);
const minX = q(xs, 0.03), maxX = q(xs, 0.97), minY = q(ys, 0.03), maxY = q(ys, 0.97);
const ids = all.filter((i) => proj[i].x >= minX && proj[i].x <= maxX && proj[i].y >= minY && proj[i].y <= maxY);
for (const i of all) if (!ids.includes(i)) keep.delete(i);
const S = 600; // caixa quadrada
const scale = (S - 40) / Math.max(maxX - minX, maxY - minY);
const ox = (S - (maxX - minX) * scale) / 2, oy = (S - (maxY - minY) * scale) / 2;
const at = new Map();
const nodes = ids.map((i, j) => {
  at.set(i, j);
  const p = proj[i];
  return [
    Math.round(ox + (p.x - minX) * scale),
    Math.round(oy + (p.y - minY) * scale),
    Math.round(Math.max(1.4, p.n.size * (p.n.hub ? 1.6 : 2)) * 10) / 10,
    p.n.kind,
    p.n.hub ? 1 : 0,
  ];
});
// Nó aceso de cada estudo: o hub mais perto de um ponto escolhido (fração da caixa), para os
// três ficarem afastados e o rótulo caber acima do nó.
const target = { "community-memory": [0.42, 0.3], "foco-contabilidade": [0.3, 0.48], "mapa-de-projeto": [0.52, 0.66] };
const used = new Set();
const lit = {};
for (const [id, [tx, ty]] of Object.entries(target)) {
  let best = -1, bd = Infinity;
  nodes.forEach(([x, y, , , hub], j) => {
    if (used.has(j)) return;
    const d = (x - tx * S) ** 2 + (y - ty * S) ** 2 - (hub ? 2500 : 0);
    if (d < bd) { bd = d; best = j; }
  });
  used.add(best);
  lit[id] = best;
}
const edges = g.edges.filter(([a, b]) => keep.has(a) && keep.has(b)).map(([a, b]) => [at.get(a), at.get(b)]);
writeFileSync(join(root, "src/lib/og-graph.json"), JSON.stringify({ size: S, lit, nodes, edges }) + "\n");
console.log(`og-graph: ${nodes.length} nós, ${edges.length} arestas, acesos: ${JSON.stringify(Object.fromEntries(Object.entries(lit).map(([k, j]) => [k, nodes[j].slice(0, 2)])))}`);
