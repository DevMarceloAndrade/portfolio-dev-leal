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

export type Insets = { right: number; bottom: number; top: number };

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
  /**
   * Fração do canvas coberta por painéis (gaveta do terminal, header, fim da
   * janela): o foco vai para o centro da área livre que sobra.
   */
  setInsets: (insets: Insets) => void;
  /**
   * Nó escolhido (clique): a vista desliza até ele (centro da área livre ao
   * lado da gaveta), aproxima, acende o nó e os vizinhos e passa a orbitar em
   * volta dele. `null` solta o foco e volta ao enquadramento padrão.
   */
  select: (id: string | null) => void;
  setRunning: (running: boolean) => void;
  /** Pausa (false) ou retoma o movimento automático (giro, pulsos, poeira). Arrastar e zoom seguem funcionando. */
  setMotion: (on: boolean) => void;
  /**
   * Destaque em repouso (o terminal fechou com nós acesos): volta ao enquadramento do hero
   * e a trilha fica fraca, como memória discreta. Um destaque novo ou a gaveta aberta tiram.
   */
  setQuiet?: (on: boolean) => void;
  dispose: () => void;
};

export const LIME = "#C6FF3D";

/** Duração aproximada das transições de foco (a mola assenta em ~650 ms). */
export const FOCUS_SMOOTH = 0.2;

/**
 * Mola criticamente amortecida (SmoothDamp): parte do repouso, não passa do
 * alvo e aceita alvo novo no meio do caminho sem tranco (a velocidade segue
 * contínua). `smooth` ≈ tempo até chegar perto do alvo, em segundos.
 */
export class Damp {
  v = 0;
  constructor(public x = 0) {}
  to(target: number, dt: number, smooth = FOCUS_SMOOTH): number {
    const omega = 2 / smooth;
    const k = omega * dt;
    const e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
    const change = this.x - target;
    const temp = (this.v + omega * change) * dt;
    this.v = (this.v - omega * temp) * e;
    this.x = target + (change + temp) * e;
    if (Math.abs(this.x - target) < 1e-4 && Math.abs(this.v) < 1e-3) {
      this.x = target;
      this.v = 0;
    }
    return this.x;
  }
  set(x: number) {
    this.x = x;
    this.v = 0;
  }
  /** Ainda em movimento rumo ao alvo. */
  moving(target: number) {
    return this.x !== target || this.v !== 0;
  }
}

/** Vizinhos de cada nó (lista de adjacência), montada sob demanda. */
export function neighborsOf(edges: [number, number][], n: number): number[][] {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  return adj;
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const tipBox = new WeakMap<HTMLElement, { h: number; bottom: number }>();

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
    // Medido só ao trocar de nó (não a cada quadro): altura do cartão e o limite de baixo,
    // acima da barra de controles do grafo e dentro da janela.
    const c = opts.container.getBoundingClientRect();
    const bar = opts.container.querySelector<HTMLElement>("[data-graph-bar]")?.getBoundingClientRect();
    let bottom = Math.min(c.height, window.innerHeight - c.top);
    if (bar?.height && bar.top - c.top > c.height * 0.5) bottom = Math.min(bottom, bar.top - c.top);
    tipBox.set(el, { h: el.offsetHeight, bottom: bottom - 8 });
  }
  const w = opts.container.clientWidth;
  const flip = x > w - 260;
  const box = tipBox.get(el);
  let top = y - 12;
  // Não cabe abaixo do nó (perto da barra ou da borda de baixo): sobe para cima dele.
  if (box && top + box.h > box.bottom) top = Math.max(8, Math.min(y - box.h - 12, box.bottom - box.h));
  el.style.transform = `translate(${Math.round(flip ? x - 16 : x + 16)}px, ${Math.round(top)}px) translateX(${flip ? "-100%" : "0"})`;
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
