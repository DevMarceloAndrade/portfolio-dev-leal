import type { CaseId } from "@/content/types";

/**
 * Cores dos estudos (as do índice da home), usadas na silhueta do grafo das imagens OG
 * (src/lib/og.tsx) e no topo dos estudos (src/components/case-graph.tsx).
 */

export const caseGraphColors = {
  violet: "#7c5cff",
  violetText: "#9580ff",
  cyan: "#2ce5ff",
  lime: "#c6ff3d",
  edge: "#94a3ff",
} as const;

const { violet, cyan, lime } = caseGraphColors;

export const caseAccent: Record<CaseId, string> = {
  "community-memory": cyan,
  "foco-contabilidade": violet,
  "mapa-de-projeto": lime,
};
