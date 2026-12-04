import type { CaseId } from "@/content/types";
import data from "./og-graph.json";

/**
 * Silhueta do grafo real (gerada por scripts/brand/build-og-graph.mjs com o layout do hero):
 * a mesma nas imagens OG e no topo dos estudos. Caixa quadrada de `size` px.
 * Nó: [x, y, raio, tipo, hub].
 */
export type SilhouetteNode = [number, number, number, string, number];
export const silhouette = data as {
  size: number;
  lit: Record<CaseId, number>;
  nodes: SilhouetteNode[];
  edges: [number, number][];
};

/** Todas as arestas num só `d` (o HTML do estudo leva um <path>, não centenas de <line>). */
export function edgesPath(skip?: number): string {
  const { nodes, edges } = silhouette;
  let d = "";
  for (const [a, b] of edges) {
    if (a === skip || b === skip) continue;
    d += `M${nodes[a]![0]} ${nodes[a]![1]}L${nodes[b]![0]} ${nodes[b]![1]}`;
  }
  return d;
}

/** Arestas do nó aceso. */
export function litEdgesPath(j: number): string {
  const { nodes, edges } = silhouette;
  let d = "";
  for (const [a, b] of edges) {
    if (a !== j && b !== j) continue;
    d += `M${nodes[a]![0]} ${nodes[a]![1]}L${nodes[b]![0]} ${nodes[b]![1]}`;
  }
  return d;
}

/** Pontos de um tipo como traços de comprimento zero (stroke-linecap round): um <path> por tipo. */
export function dotsByKind(skip?: number): [string, string][] {
  const out = new Map<string, string>();
  silhouette.nodes.forEach(([x, y, , kind], j) => {
    if (j === skip) return;
    out.set(kind, `${out.get(kind) ?? ""}M${x} ${y}h0`);
  });
  return [...out.entries()];
}
