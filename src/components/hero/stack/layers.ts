/**
 * Geometria da Pilha Arquitetural Isométrica, sem three.js e sem DOM: o servidor usa para
 * posicionar etiquetas, guias e colchete no HTML (pose de repouso), e a cena usa a mesma
 * conta para enquadrar a câmera e projetar as guias ao vivo. Assim o pôster estático, o
 * overlay do SSR e o WebGL caem no mesmo lugar, em qualquer tamanho (câmera ortográfica:
 * tudo é proporção da caixa do palco).
 *
 * Nenhum texto aqui: os rótulos vêm de `archStack` em src/content/hero.ts.
 */
import type { StackLayerId } from "@/content/hero";

export const LAYER_IDS: readonly StackLayerId[] = ["agents", "mcp", "memory", "rag"];

/**
 * Lado da placa, meia placa, espessura do vidro e passo vertical entre placas (unidades de
 * mundo). Na tela o losango tem 7,07 de altura, a laje mais T·cos 30° ≈ 1,1, e o passo vale
 * GAP·cos 30° ≈ 6,8 (≈ 0,97 do losango): a ponta da frente de uma placa (com a espessura)
 * para ≈ 2,2 acima do centro da placa de baixo, que fica coberta só no quinto de trás. Cada
 * superfície mostra o miolo inteiro, e a laje grossa (aresta de cima clara, face lateral
 * translúcida) lê como vidro, não como folha.
 */
export const S = 10;
export const HALF = S / 2;
export const T = 1.3;
export const GAP = 7.9;
export const ELEV = (30 * Math.PI) / 180;
export const AZ = Math.PI / 4;

/** Levitação (mundo) da camada em hover e da camada acesa: ≈ 20 px a 1440. */
export const HOVER_LIFT = 1.0;
export const LIT_LIFT = 0.3;

/** Altura (topo do vidro) da camada i, 0 = Agentes no alto. */
export const topY = (i: number) => (1.5 - i) * GAP;

/**
 * Faixa vertical da chuva de dígitos e dos feixes: nascem logo abaixo da placa 04 e quase
 * todos somem logo acima da 01 (≈ 40 px na tela); só os feixes de acento (TALL, todos do
 * lado direito, longe do título) sobem um pouco mais.
 */
export const RAIN_Y0 = topY(3) - T - 0.8;
export const RAIN_TOP = topY(0) + GAP * 0.34;
export const RAIN_Y1 = topY(0) + 2.6;
/** Índices de BEAMS que sobem acima da pilha (finos, de acento; lado direito da tela). */
export const TALL: readonly number[] = [5, 7, 11];

/**
 * Feixes volumétricos (índices de BEAMS) e quanto cada um sobe acima do topo da placa 01
 * (mundo). O 0 (eixo) é fino e é o único que vira lima no fluxo aceso; a luz larga fica em
 * três feixes fora do eixo (direita, fundo e frente), como na referência: o miolo de cada
 * placa não acumula halo sobre halo.
 */
export const SHAFTS: readonly (readonly [number, number])[] = [
  [0, 3.6],
  [1, 3.0],
  [2, 2.6],
  [5, 3.2],
];

/**
 * Colunas de luz (x, z). O 0 é o eixo (fios finos; o fluxo aceso passa por ele), 1–4 são os
 * secundários, espalhados num anel de raio ≈ 2,3–2,8 (longe do miolo das placas), e os
 * demais, finos, vão rareando para as bordas.
 */
export const BEAMS: readonly (readonly [number, number])[] = [
  [0, 0],
  [2.35, -1.05],
  [-1.25, 2.45],
  [1.55, 2.1],
  [-2.3, -1.5],
  [3.3, -2.6],
  [-3.4, 1.0],
  [3.7, 0.9],
  [-1.9, -3.4],
  [0.4, 3.7],
  [-3.9, -0.4],
  [1.6, -3.7],
];
/** Quantos feixes contam como "perto do eixo" (largos, do caminho quente). */
export const NEAR = 5;

/**
 * Colunas só de dígitos (sem feixe): espiral áurea num anel de raio 1,4–4,2: o miolo (onde
 * a ponta da placa de cima encontra o centro da de baixo) fica só com os fios do eixo.
 */
export const RAIN_ONLY: readonly (readonly [number, number])[] = Array.from({ length: 22 }, (_, i) => {
  const a = i * 2.39996 + 0.7;
  const r = 1.4 + Math.pow(i / 22, 1.2) * 2.8;
  return [+(Math.cos(a) * r).toFixed(3), +(Math.sin(a) * r).toFixed(3)] as const;
});

/** Modo do palco: "wide" reserva a coluna das etiquetas à direita e o colchete à esquerda. */
export type StageMode = "wide" | "narrow";

type Frame = { aspect: number; padL: number; padR: number; padT: number; padB: number };

/**
 * Enquadramento por modo, em frações da caixa do palco. `aspect` = largura / altura e tem de
 * bater com o aspect-ratio do CSS (hero-stack.module.css) e com o pôster.
 */
export const FRAMES: Record<StageMode, Frame> = {
  // padL/padT: a altura é que limita a escala (até padL ≈ 0,195 a largura sobra), então o
  // padL só empurra a pilha para a direita, sem encolher; o padT a desce (e encolhe ≈ 3 %):
  // com o teto da coluna da pilha (hero.module.css, --stack-cap, e a pilha de 46rem só em
  // telas ≥ 1600 × 1000), o colchete fica a ≥ 95 px do fim do subtítulo do hero e a aresta
  // da placa 01 a ≥ 69 px do fim do "Leal" (medidos de 1280 a 1920, PT e EN)
  wide: { aspect: 0.9, padL: 0.19, padR: 0.33, padT: 0.115, padB: 0.012 },
  narrow: { aspect: 0.64, padL: 0.03, padR: 0.03, padT: 0.05, padB: 0.012 },
};

/**
 * Coluna das etiquetas (modo wide): borda esquerda, em fração da largura. A pilha fica à
 * esquerda dela; a ficha da camada inspecionada abre na coluna, logo abaixo da etiqueta, e
 * as etiquetas do outro lado deslizam para dar lugar (hero-stack.tsx).
 */
export const TAG_X = 0.725;

export type Cam = { az: number; el: number };
export const REST_CAM: Cam = { az: AZ, el: ELEV };

/** Coordenadas de vista (x para a direita, y para cima) de um ponto do mundo, câmera ortográfica. */
export function viewXY(x: number, y: number, z: number, cam: Cam = REST_CAM): [number, number] {
  const sa = Math.sin(cam.az);
  const ca = Math.cos(cam.az);
  const se = Math.sin(cam.el);
  const ce = Math.cos(cam.el);
  return [x * ca - z * sa, -x * se * sa + y * ce - z * se * ca];
}

export type Fit = {
  /** Frustum ortográfico em unidades de vista. */
  left: number;
  right: number;
  top: number;
  bottom: number;
};

/** Extensão da pilha que o enquadramento precisa conter. */
function stackBounds(cam: Cam) {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const x of [-HALF, HALF])
    for (const z of [-HALF, HALF])
      for (const y of [topY(0) + 0.9, topY(3) - T - 0.25]) {
        const [vx, vy] = viewXY(x, y, z, cam);
        x0 = Math.min(x0, vx);
        x1 = Math.max(x1, vx);
        y0 = Math.min(y0, vy);
        y1 = Math.max(y1, vy);
      }
  return { x0, x1, y0, y1 };
}

/**
 * Frustum que encaixa a pilha (na pose de repouso, para não "respirar" com o parallax) no
 * retângulo útil do modo, numa caixa de proporção `aspect`. Independe de pixels.
 */
export function fitFrame(mode: StageMode): Fit {
  const f = FRAMES[mode];
  const b = stackBounds(REST_CAM);
  // caixa de 1 × (1/aspect): o retângulo útil em frações
  const W = 1;
  const H = 1 / f.aspect;
  const aw = W * (1 - f.padL - f.padR);
  const ah = H * (1 - f.padT - f.padB);
  const k = Math.max((b.x1 - b.x0) / aw, (b.y1 - b.y0) / ah); // unidades por "fração de largura"
  const cxF = W * f.padL + aw / 2;
  const cyF = H * f.padT + ah / 2;
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  const left = cx - cxF * k;
  const top = cy + cyF * k;
  return { left, right: left + W * k, top, bottom: top - H * k };
}

/** Projeta um ponto do mundo em frações (0..1) da caixa do palco. */
export function project(fit: Fit, x: number, y: number, z: number, cam: Cam = REST_CAM): [number, number] {
  const [vx, vy] = viewXY(x, y, z, cam);
  return [(vx - fit.left) / (fit.right - fit.left), (fit.top - vy) / (fit.top - fit.bottom)];
}

export type Anchors = {
  /** Canto direito de cada placa (início da guia), em frações. */
  corners: [number, number][];
  /** Canto esquerdo das placas 0 e 3 (colchete). */
  bracket: [[number, number], [number, number]];
};

/** Âncoras das guias e do colchete; `lifts` = deslocamento vertical atual de cada placa. */
export function anchors(fit: Fit, cam: Cam = REST_CAM, lifts: readonly number[] = [0, 0, 0, 0]): Anchors {
  const corners = LAYER_IDS.map((_, i) => project(fit, HALF, topY(i) + (lifts[i] ?? 0) - T / 2, -HALF, cam));
  const a = project(fit, -HALF, topY(0) + (lifts[0] ?? 0) - T / 2, HALF, cam);
  const b = project(fit, -HALF, topY(3) + (lifts[3] ?? 0) - T / 2, HALF, cam);
  return { corners, bracket: [a, b] };
}

/**
 * O mesmo que `anchors`, escrito num buffer (cantos 0–3 em x,y e o colchete): a cena chama a
 * cada quadro sem alocar nada.
 */
export function anchorsInto(out: Float64Array, fit: Fit, cam: Cam, lifts: ArrayLike<number>): void {
  for (let i = 0; i < 4; i++) {
    const [x, y] = project(fit, HALF, topY(i) + (lifts[i] ?? 0) - T / 2, -HALF, cam);
    out[i * 2] = x;
    out[i * 2 + 1] = y;
  }
  const a = project(fit, -HALF, topY(0) + (lifts[0] ?? 0) - T / 2, HALF, cam);
  const b = project(fit, -HALF, topY(3) + (lifts[3] ?? 0) - T / 2, HALF, cam);
  out[8] = a[0];
  out[9] = a[1];
  out[10] = b[0];
  out[11] = b[1];
}

/** Âncoras de repouso por modo (SSR: posição fixa das etiquetas). */
export function restAnchors(mode: StageMode): Anchors {
  return anchors(fitFrame(mode));
}

/* ------------------------------------------------------------------ picking 2D */

type P2 = readonly [number, number];

function inPoly(x: number, y: number, p: readonly P2[]): boolean {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i]!;
    const [xj, yj] = p[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Rótulo de borda (aba) de cada camada no plano local da placa: face, início, comprimento máximo e altura. */
export function edgeTabRect(): { face: "front" | "right"; u0: number; len: number; y0: number; y1: number } {
  // as quatro abas na mesma aresta (frontal esquerda), da altura da espessura do vidro e
  // pouco abaixo dela: não invadem a placa de baixo
  return { face: "front", u0: -HALF + 0.35, len: 8.4, y0: -T + 0.1, y1: -0.08 };
}

/**
 * Camada sob o ponto (frações da caixa), na pose de repouso: a levitação do hover não entra
 * na conta, então o pick não realimenta o próprio hover (sem cintilação na borda) e o clique
 * cai na mesma camada que o hover mostrou. Ordem: guia/etiqueta à direita, aba, o MIOLO de
 * cada placa (losango interno, 72 % do lado: o que se vê pelo vidro é a placa de baixo, não a
 * ponta da de cima) e, por último, o casco inteiro de cima para baixo. Devolve -1 fora da
 * pilha.
 */
export function pickLayer(mode: StageMode, fit: Fit, fx: number, fy: number, cam: Cam, hovered = -1): number {
  const proj = (x: number, y: number, z: number) => project(fit, x, y, z, cam);
  if (mode === "wide") {
    // zona à direita do canto, na faixa entre o canto e a etiqueta (onde corre a guia)
    const a = anchors(fit, cam);
    const rest = restAnchors("wide");
    for (let i = 0; i < 4; i++) {
      const [cx, cy] = a.corners[i]!;
      const ty = rest.corners[i]![1];
      const pad = 0.018;
      if (fx >= cx - 0.01 && fx <= TAG_X && fy >= Math.min(cy, ty) - pad && fy <= Math.max(cy, ty) + pad) return i;
    }
  }
  for (let i = 0; i < 4; i++) {
    const Y = topY(i);
    const r = edgeTabRect();
    const u1 = r.face === "front" ? r.u0 + 5.2 : r.u0 - 5.2; // comprimento típico da aba
    const q: P2[] =
      r.face === "front"
        ? [proj(r.u0, Y + r.y1, HALF), proj(u1, Y + r.y1, HALF), proj(u1, Y + r.y0, HALF), proj(r.u0, Y + r.y0, HALF)]
        : [proj(HALF, Y + r.y1, r.u0), proj(HALF, Y + r.y1, u1), proj(HALF, Y + r.y0, u1), proj(HALF, Y + r.y0, r.u0)];
    if (inPoly(fx, fy, q)) return i;
  }
  const inner = HALF * 0.72;
  for (let i = 0; i < 4; i++) {
    const Y = topY(i) + (i === hovered ? HOVER_LIFT : 0);
    const core: P2[] = [proj(-inner, Y, -inner), proj(inner, Y, -inner), proj(inner, Y, inner), proj(-inner, Y, inner)];
    if (inPoly(fx, fy, core)) return i;
  }
  // histerese: a camada em hover (levitando) segue "pegável" no casco erguido, senão o
  // ponteiro sobre a parte que subiu cairia na placa de cima e o hover piscaria
  if (hovered >= 0 && hovered < 4) {
    const Y = topY(hovered) + HOVER_LIFT;
    const lifted: P2[] = [
      proj(-HALF, Y + 0.25, -HALF),
      proj(HALF, Y + 0.25, -HALF),
      proj(HALF, Y - T - HOVER_LIFT, -HALF),
      proj(HALF, Y - T - HOVER_LIFT, HALF),
      proj(-HALF, Y - T - HOVER_LIFT, HALF),
      proj(-HALF, Y + 0.25, HALF),
    ];
    if (inPoly(fx, fy, lifted)) return hovered;
  }
  for (let i = 0; i < 4; i++) {
    const Y = topY(i);
    // casco com uma folga de 0,25 em cima (a levitação do hover entra pela histerese acima)
    const hull: P2[] = [
      proj(-HALF, Y + 0.25, -HALF),
      proj(HALF, Y + 0.25, -HALF),
      proj(HALF, Y - T, -HALF),
      proj(HALF, Y - T, HALF),
      proj(-HALF, Y - T, HALF),
      proj(-HALF, Y + 0.25, HALF),
    ];
    if (inPoly(fx, fy, hull)) return i;
  }
  return -1;
}
