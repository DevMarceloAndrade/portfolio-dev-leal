import type { MapRecord } from "@/lib/map/query";
import { nodeId } from "@/lib/graph-bus";
import { graphKinds, type GraphKind } from "@/content/hero";

/**
 * Usado só por scripts/brand/build-og-graph.mjs (o desenho do grafo na imagem OG), por isso
 * mora aqui, ao lado dele. O hero não usa mais grafo: lá está a Pilha Arquitetural
 * Isométrica (src/components/hero/stack).
 *
 * Monta o grafo a partir dos registros reais do index.json: um nó por registro,
 * agrupado por `kind` (cada tipo é uma região de uma esfera) e por escopo dentro
 * dela; arestas por proximidade de caminho (mesmo arquivo, mesma pasta) e por
 * vizinhança espacial dentro do grupo. Tudo determinístico (hash do id).
 */

export type GraphNode = {
  id: string;
  kind: GraphKind;
  key: string;
  path: string;
  scope: string;
  x: number;
  y: number;
  z: number;
  size: number;
  /** Nó-âncora: maior e com rótulo permanente (ponto focal do grupo). */
  hub: boolean;
};

export type GraphData = {
  nodes: GraphNode[];
  /** Pares de índices em `nodes`. */
  edges: [number, number][];
  /** 1 quando a aresta liga dois nós do mesmo tipo (mais forte: desenha os grupos). */
  same: Uint8Array;
  /** Vizinhos de cada nó (para o destaque por clique). */
  index: Map<string, number>;
};

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function gauss(r: () => number): number {
  const u = Math.max(r(), 1e-6);
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function dirOf(path: string): string {
  const i = path.lastIndexOf("/");
  return i < 0 ? "." : path.slice(0, i);
}

const KNOWN = new Set<string>(graphKinds);

export function buildGraph(records: MapRecord[], opts: { maxNodes?: number; maxHubs?: number } = {}): GraphData {
  let recs = records.filter((r) => KNOWN.has(r.kind));
  if (opts.maxNodes && recs.length > opts.maxNodes) {
    // Amostra estável: mantém todos os tipos pequenos e afina os grandes.
    const ratio = opts.maxNodes / recs.length;
    recs = recs.filter((r) => r.kind !== "symbols" || hash(nodeId(r)) % 1000 < ratio * 1000 * 0.8);
  }

  // Centros dos grupos numa esfera de Fibonacci, com o maior grupo no meio da frente.
  const byKind = new Map<GraphKind, MapRecord[]>();
  for (const r of recs) {
    const k = r.kind as GraphKind;
    if (!byKind.has(k)) byKind.set(k, []);
    byKind.get(k)!.push(r);
  }
  const kinds = graphKinds.filter((k) => byKind.has(k));
  const centers = new Map<GraphKind, [number, number, number]>();
  const R = 7.2;
  kinds.forEach((k, i) => {
    if (i === 0) {
      centers.set(k, [0, 0, 0]);
      return;
    }
    const n = kinds.length - 1;
    const t = (i - 0.5) / n;
    const y = 1 - 2 * t;
    const rad = Math.sqrt(1 - y * y);
    const phi = i * 2.399963;
    centers.set(k, [Math.cos(phi) * rad * R, y * R * 0.82, Math.sin(phi) * rad * R]);
  });

  const nodes: GraphNode[] = [];
  for (const k of kinds) {
    const list = byKind.get(k)!;
    const [cx, cy, cz] = centers.get(k)!;
    const spread = 0.9 + Math.sqrt(list.length) * (k === kinds[0] ? 0.33 : 0.42);
    // Subcentros por escopo (pasta lógica) dentro do grupo.
    const scopes = new Map<string, [number, number, number]>();
    for (const r of list) {
      const sc = r.scope || dirOf(r.path);
      if (!scopes.has(sc)) {
        const sr = rng(hash(k + sc));
        scopes.set(sc, [gauss(sr) * spread * 0.55, gauss(sr) * spread * 0.55, gauss(sr) * spread * 0.55]);
      }
    }
    for (const r of list) {
      const id = nodeId(r);
      const sr = rng(hash(id));
      const [sx, sy, sz] = scopes.get(r.scope || dirOf(r.path))!;
      const local = spread * 0.42;
      nodes.push({
        id,
        kind: k,
        key: r.key,
        path: r.path,
        scope: r.scope,
        x: cx + sx + gauss(sr) * local,
        y: cy + sy + gauss(sr) * local,
        z: cz + sz + gauss(sr) * local,
        size: k === "symbols" ? 0.75 + Math.min(r.symbol.split(",").length, 8) * 0.07 : k === "fact" || k === "domain" ? 1.05 : 0.95,
        hub: false,
      });
    }
  }

  const index = new Map<string, number>();
  nodes.forEach((n, i) => index.set(n.id, i));

  const seen = new Set<string>();
  const edges: [number, number][] = [];
  const add = (a: number, b: number) => {
    if (a === b) return;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push([a, b]);
  };

  // 1) Mesmo arquivo (tipos diferentes): rota ↔ símbolos ↔ seção ↔ fato.
  const byPath = new Map<string, number[]>();
  nodes.forEach((n, i) => {
    if (!byPath.has(n.path)) byPath.set(n.path, []);
    byPath.get(n.path)!.push(i);
  });
  // Grupos grandes (ex.: as dependências do package.json) viram corrente, não leque.
  for (const ids of byPath.values()) {
    if (ids.length <= 5) for (let i = 1; i < ids.length; i++) add(ids[0], ids[i]);
    else for (let i = 1; i < ids.length; i++) add(ids[i - 1], ids[i]);
  }

  // 2) Os 2 vizinhos espaciais mais próximos dentro do mesmo tipo (mantém os grupos coesos).
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    let best = -1;
    let second = -1;
    let bd = Infinity;
    let sd = Infinity;
    for (let j = 0; j < nodes.length; j++) {
      if (i === j || nodes[j].kind !== a.kind) continue;
      const b = nodes[j];
      const d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
      if (d < bd) {
        second = best;
        sd = bd;
        best = j;
        bd = d;
      } else if (d < sd) {
        second = j;
        sd = d;
      }
    }
    if (best >= 0) add(i, best);
    if (second >= 0) add(i, second);
  }

  const same = new Uint8Array(edges.length);
  const degree = new Uint16Array(nodes.length);
  edges.forEach(([a, b], i) => {
    same[i] = nodes[a].kind === nodes[b].kind ? 1 : 0;
    degree[a]++;
    degree[b]++;
  });

  // Âncoras: os nós mais conectados com rótulo curto (mas legível: nada de "ios" ou "[id]"
  // soltos, que no hero em repouso liam como sobra de hover), no máximo 2 por tipo e
  // afastados entre si, para a cena ter pontos focais espalhados.
  const maxHubs = opts.maxHubs ?? 8;
  const order = nodes
    .map((n, i) => i)
    .filter((i) => nodes[i].kind !== "fact" && nodes[i].kind !== "doc" && nodes[i].key.length <= 16 && nodes[i].key.length >= 4 && !/^[(.[]/.test(nodes[i].key))
    .sort((a, b) => degree[b] - degree[a] || nodes[a].key.localeCompare(nodes[b].key));
  const perKind = new Map<string, number>();
  const chosen: number[] = [];
  const keys = new Set<string>();
  for (const i of order) {
    if (chosen.length >= maxHubs) break;
    const n = nodes[i];
    if ((perKind.get(n.kind) ?? 0) >= 2 || keys.has(n.key)) continue;
    if (chosen.some((j) => (nodes[j].x - n.x) ** 2 + (nodes[j].y - n.y) ** 2 + (nodes[j].z - n.z) ** 2 < 9)) continue;
    chosen.push(i);
    keys.add(n.key);
    perKind.set(n.kind, (perKind.get(n.kind) ?? 0) + 1);
  }
  for (const i of chosen) {
    nodes[i].hub = true;
    nodes[i].size *= 2.6;
  }

  return { nodes, edges, same, index };
}

/** Vizinhos diretos de um nó (inclui o próprio). */
export function neighborsOf(data: GraphData, i: number): number[] {
  const out = [i];
  for (const [a, b] of data.edges) {
    if (a === i) out.push(b);
    else if (b === i) out.push(a);
  }
  return out;
}
