import type { GraphData, GraphNode } from "./graph-data";

/** Contrato comum aos dois motores (WebGL e 2D). */
export type GraphEngineOptions = {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  tooltip: HTMLElement;
  /** Camada de rótulos (âncoras e nós acesos), posicionada pelo motor. */
  labels: HTMLElement;
  data: GraphData;
  colors: Record<string, string>;
  kindLabels: Record<string, string>;
  tooltipClick: string;
  reduced: boolean;
  mobile: boolean;
  onNodeClick: (node: GraphNode) => void;
  onLitChange: (count: number) => void;
  onReady?: () => void;
  /** Nível de zoom (1 = enquadramento padrão; maior = mais perto). */
  onZoom?: (level: number) => void;
  /** Roda sem Ctrl/⌘ sobre o grafo do hero: a interface mostra a dica. */
  onWheelHint?: () => void;
  /** A roda pura passou a dar zoom no hero (grafo ativo) ou deixou de dar. */
  onWheelEngage?: (on: boolean) => void;
  /** Ponto (coordenadas do cliente) sobre o texto do hero: ali a roda não ativa o zoom. */
  wheelBlocked?: (clientX: number, clientY: number) => boolean;
};

/** Limites do zoom (nível 1 = enquadramento padrão). */
export const ZOOM_MIN = 0.6;
export const ZOOM_MAX = 6;
/** No modo explorar (tela cheia) dá para chegar mais perto. */
export const ZOOM_MAX_EXPLORE = 8;

export type GraphEngine = {
  /** Lima em todos os ids conhecidos; pesos 0..1 alinhados. Lista vazia apaga. */
  setLit: (ids: string[], weights?: number[], labels?: string[], keepView?: boolean) => void;
  /** Zoom pelos botões: factor > 1 aproxima; sem ponto, no centro. */
  zoomBy: (factor: number, at?: { x: number; y: number }) => void;
  /** Volta ao enquadramento padrão (zoom 1, sem deslocamento). */
  resetView: () => void;
  /** Modo explorar: tela cheia, roda dá zoom sem modificador, arrasto com Shift move. */
  setExplore: (on: boolean) => void;
  /** Fração da tela coberta por painéis (gaveta do terminal): o foco desvia para a área livre. */
  setInsets: (insets: { right: number; bottom: number }) => void;
  setRunning: (running: boolean) => void;
  /** Pausa (false) ou retoma o movimento automático (giro, pulsos, poeira). Arrastar e zoom seguem funcionando. */
  setMotion: (on: boolean) => void;
  dispose: () => void;
};

export const LIME = "#C6FF3D";

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Escreve o tooltip (DOM direto, sem React, para não renderizar a cada quadro). */
export function showTooltip(
  el: HTMLElement,
  node: GraphNode | null,
  x: number,
  y: number,
  opts: Pick<GraphEngineOptions, "colors" | "kindLabels" | "tooltipClick" | "container">,
) {
  if (!node) {
    el.dataset.show = "false";
    return;
  }
  if (el.dataset.node !== node.id) {
    el.dataset.node = node.id;
    el.replaceChildren();
    const head = document.createElement("span");
    head.className = "kind";
    head.style.color = opts.colors[node.kind] ?? "#fff";
    head.textContent = opts.kindLabels[node.kind] ?? node.kind;
    const key = document.createElement("strong");
    key.textContent = node.key;
    const path = document.createElement("span");
    path.className = "path";
    path.textContent = node.path;
    const hint = document.createElement("span");
    hint.className = "hint";
    hint.textContent = opts.tooltipClick;
    el.append(head, key, path, hint);
  }
  const w = opts.container.clientWidth;
  const flip = x > w - 260;
  el.style.transform = `translate(${Math.round(flip ? x - 16 : x + 16)}px, ${Math.round(y - 12)}px) translateX(${flip ? "-100%" : "0"})`;
  el.dataset.show = "true";
}

/** Escolhe o nó mais próximo do ponteiro entre posições já projetadas (px). */
export function pickNearest(
  sx: Float32Array,
  sy: Float32Array,
  visible: Uint8Array,
  px: number,
  py: number,
  radius: number,
): number {
  let best = -1;
  let bd = radius * radius;
  for (let i = 0; i < sx.length; i++) {
    if (!visible[i]) continue;
    const dx = sx[i] - px;
    const dy = sy[i] - py;
    const d = dx * dx + dy * dy;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}
