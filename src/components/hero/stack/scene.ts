/**
 * Pilha Arquitetural Isométrica em WebGL (three.js), carregada sob demanda pelo hero.
 *
 * 4 placas de vidro (caixa com espessura; shader próprio: tinta diagonal, brilho especular
 * que varre, borda, circuito procedural nos canais R/G/B da textura), estruturas
 * instanciadas por camada, cilindro FTS5, colunas de luz e chuva de dígitos em duas
 * passadas (atravessam o vidro), tronco lima do fluxo aceso, bloom e um corte suave que
 * preserva o matiz (o lima continua lima, não estoura em branco).
 *
 * Ciclo de vida: mountStack() → { destroy, setHover, setLit, ... }. destroy() libera
 * geometrias, materiais, texturas, alvos do composer e o renderer, e tira os ouvintes.
 * Perda de contexto: pausa e avisa (o wrapper volta ao pôster e remonta).
 */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import type { StackLayer } from "@/content/hero";
import {
  anchorsInto,
  AZ,
  BEAMS,
  ELEV,
  edgeTabRect,
  fitFrame,
  FRAMES,
  GAP,
  HALF,
  HOVER_LIFT,
  LIT_LIFT,
  pickLayer,
  S,
  T,
  topY,
  type Anchors,
  type Cam,
  type Fit,
  type StageMode,
} from "./layers";
import { buildRain, type FlowUniforms } from "./rain";
import { glyphAtlas, plateSteps, tabCanvas, type PlateTex } from "./textures";

export type StackSceneOpts = {
  host: HTMLElement;
  /** Canvas e contexto WebGL2 do teste de suporte (reaproveitados: criar contexto é caro). */
  probe?: { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext };
  layers: StackLayer[];
  mode: StageMode;
  reduced: boolean;
  coarse: boolean;
  /**
   * Toque ou tela < 1024 px: GPU integrada/bateria. Contexto "low-power", sem bloom (o halo
   * já está no shader do feixe), alvo de 8 bits e teto de 20 fps em repouso.
   */
  lowGpu: boolean;
  /** Família da mono do site (valor de --ff-mono). */
  font: string;
  /**
   * Entrada animada (placas descendo). Desligada quando o pôster já está na tela: a cena
   * entra por cima dele na pose de repouso (crossfade sem imagem dupla).
   */
  intro: boolean;
  onAnchors: (a: Anchors) => void;
  onReady: () => void;
  onLost: () => void;
  isCancelled: () => boolean;
};

/** Força do bloom (o limiar fica alto: só miolos de feixe, bordas e pulsos passam). */
const BLOOM = 0.6;

export type StackScene = {
  destroy(): void;
  setHover(i: number): void;
  setLit(i: number): void;
  setPaused(p: boolean): void;
  setVisible(v: boolean): void;
  setScrolling(s: boolean): void;
  setMode(m: StageMode): void;
  setPointer(nx: number, ny: number, inside: boolean): void;
  /** prefers-reduced-motion mudou com a página aberta: corta parallax, levitação e intro. */
  setReduced(r: boolean): void;
  /** `hovered`: camada em hover (histerese da levitação). */
  pick(fx: number, fy: number, hovered?: number): number;
  /** Quadros desenhados desde a montagem (diagnóstico: com a cena parada, não muda). */
  frames(): number;
  /** Quadro atual como PNG (gera o pôster estático: scripts/stack-poster.mjs). */
  snapshot(): string;
};

/** Paleta do site: ciano domina, violeta só nos LEDs dos chips (≤10 % da área), lima = aceso. */
const C = {
  cyan: new THREE.Color("#2ce5ff"),
  rain: new THREE.Color("#4fe9ff"),
  teal: new THREE.Color("#35e8e6"),
  violet: new THREE.Color("#9580ff"),
  lime: new THREE.Color("#c6ff3d"),
  // vidro: ciano esbranquiçado sem puxar para o azul (G ≥ B)
  glass: new THREE.Color("#93f4f4"),
};
/**
 * Matiz por camada, do ciano do site (#2CE5FF, agentes) ao teal (RAG): um eixo só, sem azul;
 * a profundidade vem da luminância (DEPTH) e da névoa, não do matiz.
 */
const ACCENTS = [C.cyan, new THREE.Color("#29e6ee"), new THREE.Color("#25e2dc"), new THREE.Color("#22dcc8")];
/**
 * Perspectiva aérea: brilho de cima para baixo (a camada em foco volta a 100 %). Leve de
 * propósito: as placas de baixo ficam atrás de mais vidro e mais chuva, e já perdem contraste
 * por isso; um degradê forte as apagava (Memory Bank e RAG precisam ler em repouso).
 */
const DEPTH = [1, 0.96, 0.93, 0.9];

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
/** Trilhos (z) dos pacotes do barramento MCP. */
const RAILS = [0.15, 0.45] as const;

type Deadline = { timeRemaining(): number };
function idle(): Promise<Deadline> {
  return new Promise((res) => {
    const w = window as Window & { requestIdleCallback?: (cb: (d: Deadline) => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(res, { timeout: 500 });
    else setTimeout(() => res({ timeRemaining: () => 8 }), 16);
  });
}

/**
 * Roda um gerador em fatias de ociosidade (no máximo ~10 ms por fatia): a textura de uma
 * placa nunca vira uma tarefa longa que atrase a primeira interação.
 */
async function sliced<R>(gen: Generator<void, R, void>, cancelled: () => boolean): Promise<R | null> {
  for (;;) {
    const dl = await idle();
    if (cancelled()) return null;
    const t0 = performance.now();
    for (;;) {
      const r = gen.next();
      if (r.done) return r.value;
      if (dl.timeRemaining() < 3 || performance.now() - t0 > 10) break;
    }
  }
}

/* ----------------------------------------------------------------- shaders */

const PLATE_VERT = /* glsl */ `
  varying vec2 vUv; varying vec3 vN; varying vec3 vL;
  void main(){ vUv = uv; vN = normal; vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
/**
 * Outra camada acesa: esta recua para um ciano escurecido (~40 % de luminância), não para
 * cinza-gelo. O lima fica como único acento e a pilha mantém o corpo (não parece desligada).
 */
const DESAT = /* glsl */ `vec3 desat(vec3 c, float d){ float l = dot(c, vec3(0.3, 0.59, 0.11)); return mix(c, vec3(0.3, 0.78, 0.92) * l, d * 0.7) * (1.0 - d * 0.22); }`;

const PLATE_FRAG = /* glsl */ `
  uniform sampler2D uTex; uniform float uTime; uniform float uDim; uniform float uLit; uniform float uPath; uniform float uHover;
  uniform float uIntro; uniform float uScan; uniform float uLitAmt; uniform float uDesat; uniform float uAbove; uniform vec2 uShift;
  uniform float uDepth; uniform vec3 uAcc; uniform vec3 uGlass; uniform vec3 uLime;
  varying vec2 vUv; varying vec3 vN; varying vec3 vL;
  float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
  ${DESAT}
  void main(){
    vec3 acc = mix(mix(uAcc, uLime, uPath * 0.15), uLime, uLit);
    // aceso: só arestas e elementos da superfície viram lima; o vidro ganha um tom, não enche
    vec3 glass = mix(uGlass, uLime, uLit * 0.1);
    vec3 rimC = mix(uGlass, uLime, uLit);
    // hover e aceso não somam: vale o maior (a placa nunca "estoura")
    float act = max(uHover, uLit);
    float k = (1.0 - uDim * 0.55) * uIntro * uDepth;
    vec3 col; float a;
    vec2 e = min(vUv, 1.0 - vUv); float m = min(e.x, e.y);
    if (vN.y > 0.5) {
      // textura sem flipY no upload (cópia direta): a inversão vertical fica aqui
      vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y));
      // sob a placa de cima (canto de trás): o desenho recua, o miolo fica limpo
      vec2 q = vL.xz + uShift;
      float cov = uAbove * (1.0 - smoothstep(-0.35, 0.35, max(abs(q.x), abs(q.y)) - ${HALF.toFixed(2)}));
      // o vidro de cima deixa ver o circuito de baixo (atenuado), como lâmina de verdade
      float vis = 1.0 - cov * 0.16;
      float ln = t.r * vis;
      float path = step(0.008, t.g);
      float spd = 0.2 + uLitAmt * 0.45;
      float p = fract(t.g * 3.0 - uTime * spd);
      float pulse = path * (pow(max(p, 0.0), 24.0) * 2.0 + pow(max(p, 0.0), 4.0) * 0.14) * vis;
      float id = floor(t.b * 255.0 + 0.5);
      float accPix = step(254.5, id) * vis;
      float isCell = step(0.5, id) * (1.0 - step(254.5, id));
      float on = step(0.5, h1(id * 1.37 + floor(uTime * (1.1 + h1(id) * 2.0) + h1(id * 3.1) * 9.0)));
      float blink = isCell * (0.16 + 0.84 * on) * vis;
      float sx = fract(uTime * 0.07) * 13.0 - 6.5;
      float scan = uScan * exp(-(((vL.x - sx) * 2.0) * ((vL.x - sx) * 2.0)));
      // aresta: o hover/aceso afina e acende a linha (fio de luz), sem halo largo para dentro
      float rim = exp(-m * 220.0) * (0.9 + act * 0.8) + exp(-m * 40.0) * 0.12 + exp(-m * 9.0) * 0.035;
      // fresnel: as duas bordas da frente (mais perto da câmera) acendem mais que as de trás
      float front = exp(-(${HALF.toFixed(2)} - max(vL.x, vL.z)) * 3.2) * 0.16;
      // vidro: gradiente especular diagonal suave + um brilho que varre
      float diag = (vUv.x + 1.0 - vUv.y) * 0.5;
      // especular/fresnel do topo: claro no canto de trás, esmaecendo para a frente
      float back = clamp(-(vL.x + vL.z) / ${(2 * S).toFixed(1)} + 0.5, 0.0, 1.0);
      float spec = pow(max(back, 0.0), 2.2) * 0.07 + smoothstep(0.15, 0.85, diag) * 0.012;
      // reflexo especular fino e fixo, na diagonal (vidro de verdade, não acrílico)
      float glint = exp(-(((diag - 0.3) * 46.0) * ((diag - 0.3) * 46.0))) * 0.07 + exp(-(((diag - 0.335) * 90.0) * ((diag - 0.335) * 90.0))) * 0.035;
      float sw = fract(uTime * 0.045) * 2.4 - 0.7;
      float sheen = exp(-(((diag - sw) * 7.0) * ((diag - sw) * 7.0))) * (0.05 + act * 0.03) * (0.4 + ln);
      // onde o feixe principal fura o vidro: poça de luz, anel e um reflexo curto para a frente
      float r = length(vL.xz);
      float along = dot(vL.xz, vec2(0.7071));
      float perp = dot(vL.xz, vec2(0.7071, -0.7071));
      float pool = exp(-r * r * 1.4) * 0.035 + smoothstep(0.05, 0.0, abs(r - 1.05)) * (0.12 + 0.05 * sin(uTime * 2.2));
      float streak = exp(-perp * perp * 30.0) * smoothstep(0.2, 0.9, along) * exp(-along * 0.55) * 0.12;
      vec3 beamCol = mix(vec3(0.62, 0.97, 1.0), uLime, max(uLit, uPath * 0.6) * uLitAmt);
      // camada acesa: borda lima cheia com um pulso que corre o perímetro
      float ang = atan(vL.z, vL.x) / 6.2831 + 0.5;
      float run = pow(max(fract(ang - uTime * 0.35), 0.0), 10.0) + pow(max(fract(ang - uTime * 0.35 + 0.5), 0.0), 10.0);
      // aceso: o pulso corre a aresta (fio fino; o miolo do vidro não recebe tinta)
      float litRim = uLit * exp(-m * 150.0) * (0.9 + run * 1.1);
      // traço estático: o hover/aceso sobe ~1,7× a máscara de linhas, mas com teto abaixo do
      // limiar do bloom (lima e ciano a ≤ 0,9 não passam dele): o desenho fica mais legível,
      // não vira mancha. O que passa do limiar é a aresta e os pulsos que correm.
      vec3 lnC = mix(mix(uAcc, uLime, uPath * 0.15), uLime, uLit * 0.6);
      float lnI = min(ln * (0.8 + act * 0.55), 0.9);
      vec3 em = lnC * lnI + acc * (pulse * (0.8 + uLit * 0.3) + min(blink * (0.6 + act * 0.2 + scan * 0.6), 0.88) + scan * ln * 0.35)
              + mix(vec3(0.7, 0.97, 1.0), uLime, uLit) * accPix * (0.24 + act * 0.2) * (0.5 + ln)
              + rimC * max(rim, litRim)
              + glass * (front + sheen + spec + glint)
              + beamCol * (pool + streak) * (1.0 - cov * 0.5);
      // preenchimento do vidro: +15 % no máximo com hover/aceso, sem tinta lima chapada
      // vidro fosco: um véu claro que cresce para o canto de trás (lê como lâmina, não como
      // tela escura com desenho)
      em += glass * (0.02 + 0.032 * back) * (1.0 + act * 0.15);
      // canto da frente: o feixe central passa bem atrás dele na tela e as duas arestas acesas
      // somam ali; o vértice perde ~30 % nos ~8 px finais (o brilho fica ao longo das arestas)
      // (depois do teto: antes dele, o canto saturado continuava saturado)
      float vtx = 1.0 - 0.35 * exp(-(${(2 * HALF).toFixed(2)} - vL.x - vL.z) * 3.0);
      em = desat(min(em * k, vec3(1.25)), uDesat) * vtx;
      // tampo quase invisível (~0,08–0,16): o que dá corpo é o circuito emissivo e a borda
      a = clamp((0.06 + 0.06 * back) * (1.0 + act * 0.15) + lnI * 0.14 + max(rim, litRim) * 0.5 + front * 0.5 + sheen * 0.5 + spec * 0.7 + glint * 0.8, 0.0, 0.85) * uIntro * (1.0 - uDim * 0.3);
      col = em + vec3(0.016, 0.045, 0.062) * a;
    } else if (vN.y < -0.5) {
      col = desat(glass * (exp(-m * 140.0) * 0.28 + 0.004) * k, uDesat); a = 0.05 * uIntro;
    } else {
      // laterais: laje grossa de vidro translúcido. Gradiente ciano que clareia para o alto,
      // fresnel no canto da frente (mais perto da câmera), chanfro claro e um realce
      // especular fino na aresta de cima; a base escurece (a laje tem peso) sem ficar opaca
      float v = vUv.y;
      float along = abs(vN.x) > 0.5 ? vL.z : vL.x;
      float corner = exp(-(${HALF.toFixed(2)} - along) * 0.5);
      float bevel = exp(-(1.0 - v) * 26.0);
      float edgeSpec = exp(-(1.0 - v) * 70.0) * (0.35 + corner * 0.9);
      float under = exp(-(1.0 - v) * 5.0) * 0.2;
      float base = smoothstep(0.0, 0.25, v);
      float grad = 0.085 + 0.17 * v;
      float fres = corner * 0.3 * (0.4 + v);
      float side = abs(vN.x) > 0.5 ? 1.0 : 0.82;
      // o chanfro puxa para o branco do vidro; a face fica no ciano da camada
      vec3 sc = mix(mix(uAcc, uGlass, 0.3 + bevel * 0.4), uLime, uLit * 0.85);
      // hover/aceso: o chanfro (a linha clara do alto) acende; a face não enche
      // as duas faces se encontram no canto da frente: o alto dele (chanfro + especular das
      // duas) estourava num ponto branco; perde ~30 % só nos ~8 px finais
      float vtx = 1.0 - 0.35 * exp(-(${HALF.toFixed(2)} - along) * 3.0) * exp(-(1.0 - v) * 3.0);
      col = sc * ((grad + fres + under) * base + bevel * (1.1 + act * 0.6)) * k * side;
      col += mix(vec3(0.85, 1.0, 1.0), uLime, uLit) * edgeSpec * 0.3 * k;
      col = desat(min(col, vec3(1.2)), uDesat) * vtx;
      // translúcida: deixa ver um pouco do que passa atrás (feixes, a placa de baixo)
      a = (0.26 + bevel * 0.3 + fres * 0.3 + edgeSpec * 0.2) * uIntro;
      col += vec3(0.006, 0.024, 0.036) * a * base;
    }
    gl_FragColor = vec4(col, a);
  }
`;

const BLOCK_VERT = /* glsl */ `
  attribute float aSeed; uniform float uTime; uniform float uWaveAmp; uniform float uIntro;
  varying vec2 vUv; varying vec3 vN; varying float vSeed; varying float vScan;
  void main(){
    vec4 c = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float sx = fract(uTime * 0.07) * 13.0 - 6.5;
    float s = exp(-(((c.x - sx) * 2.0) * ((c.x - sx) * 2.0)));
    vec3 p = position;
    float h = 1.0 + uWaveAmp * (s * 1.5 + 0.3 * (0.5 + 0.5 * sin(uTime * 1.6 + aSeed * 40.0)));
    p.y *= h * max(uIntro, 0.001);
    vScan = s * step(0.001, uWaveAmp);
    vUv = uv; vN = normal; vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  }
`;
const BLOCK_FRAG = /* glsl */ `
  uniform float uTime; uniform float uDim; uniform float uLit; uniform float uPath; uniform float uHover; uniform float uIntro;
  uniform vec3 uAcc; uniform vec3 uLime; uniform float uPattern; uniform float uBright; uniform float uDesat; uniform vec3 uLed; uniform float uLedAmt; uniform float uDepth;
  varying vec2 vUv; varying vec3 vN; varying float vSeed; varying float vScan;
  float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
  ${DESAT}
  void main(){
    vec3 acc = mix(mix(uAcc, uLime, uPath * 0.15), uLime, uLit);
    float k = (1.0 - uDim * 0.55) * uIntro * uDepth;
    vec2 fw = fwidth(vUv); vec2 e = min(vUv, 1.0 - vUv) / max(fw, vec2(1e-4));
    float edge = 1.0 - smoothstep(0.4, 1.6, min(e.x, e.y));
    float top = step(0.5, vN.y);
    float shade = top > 0.5 ? 1.0 : (abs(vN.x) > 0.5 ? 0.62 : 0.4);
    float pat = 0.0;
    if (uPattern > 0.5 && uPattern < 1.5) {
      vec2 g = vUv * vec2(12.0, 4.0); vec2 f = fract(g) - 0.5; vec2 ci = floor(g);
      float on = step(0.45, h1(ci.x * 7.0 + ci.y * 13.0 + vSeed * 91.0 + floor(uTime * (1.4 + h1(vSeed) * 2.0) + h1(ci.x + ci.y * 5.0) * 4.0)));
      pat = top * (1.0 - smoothstep(0.16, 0.24, max(abs(f.x), abs(f.y)))) * (0.12 + 0.88 * on);
      pat += (1.0 - top) * step(0.5, fract(vUv.x * 24.0)) * step(0.2, vUv.y) * step(vUv.y, 0.5) * 0.35;
    } else if (uPattern > 1.5 && uPattern < 2.5) {
      // tela de terminal digitando (frente/lado) e cursor no topo
      float row = floor(vUv.y * 6.0); float fy = fract(vUv.y * 6.0);
      float typed = fract(uTime * 0.35 + vSeed * 3.0);
      float len = 0.2 + 0.7 * h1(row + vSeed * 31.0 + floor(uTime * 0.35 + vSeed * 3.0));
      float vis = step(5.0 - row, typed * 6.0);
      float on = step(0.32, fy) * step(fy, 0.68) * step(0.1, vUv.x) * step(vUv.x, 0.1 + len * 0.8) * vis;
      float cur = step(0.5, fract(uTime * 1.6 + vSeed)) * step(abs(vUv.x - 0.1 - len * 0.8 - 0.04), 0.03) * step(0.32, fy) * step(fy, 0.68) * step(abs(row - (5.0 - floor(typed * 6.0))), 0.5);
      pat = (1.0 - top) * (on * 0.85 + cur);
      pat += top * (1.0 - smoothstep(0.12, 0.17, length(vUv - 0.5))) * (0.45 + 0.4 * sin(uTime * 3.0 + vSeed * 20.0));
    } else if (uPattern > 3.5) {
      // núcleo de agente: anel no tampo, ponto central que respira e pinos nas laterais
      vec2 q = vUv - 0.5; float r = length(q);
      float ringT = smoothstep(0.035, 0.0, abs(r - 0.31)) + smoothstep(0.025, 0.0, abs(r - 0.2)) * 0.35;
      float dotC = smoothstep(0.1, 0.05, r) * (0.55 + 0.45 * sin(uTime * 2.0 + vSeed * 30.0));
      float pins = step(0.5, fract(vUv.x * 10.0)) * (1.0 - top) * step(vUv.y, 0.5);
      pat = top * (ringT * 0.9 + dotC) + pins * 0.45;
    } else if (uPattern > 2.5) {
      float pins = step(0.5, fract(vUv.x * 16.0)) * (1.0 - top) * step(vUv.y, 0.55);
      vec2 g = vUv * 5.0; vec2 f = fract(g) - 0.5; vec2 ci = floor(g);
      float on = step(0.5, h1(ci.x * 3.0 + ci.y * 11.0 + vSeed * 17.0 + floor(uTime * 2.2)));
      pat = pins * 0.5 + top * (1.0 - smoothstep(0.22, 0.3, max(abs(f.x), abs(f.y)))) * (0.14 + 0.86 * on) * 0.75;
    }
    float act = max(uHover, uLit);
    vec3 em = acc * (edge * (0.82 + act * 0.3) + shade * 0.04 + pat * 0.85 + vScan * (0.1 + edge * 0.55)) * uBright * (1.0 - uLit * 0.3);
    // LED de status (violeta, pequeno: o único violeta da cena)
    float led = top * (1.0 - step(0.075, max(abs(vUv.x - 0.8), abs(vUv.y - 0.2)))) * (0.55 + 0.45 * step(0.5, fract(uTime * 0.9 + vSeed * 7.0)));
    em += uLed * led * uLedAmt * (1.0 - uLit);
    em = desat(min(em * k, vec3(1.15)), uDesat);
    float a = (0.4 * shade + edge * 0.45) * uIntro;
    gl_FragColor = vec4(em + vec3(0.008, 0.025, 0.04) * a, a);
  }
`;

const LINE_VERT = /* glsl */ `attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const LINE_FRAG = /* glsl */ `
  uniform vec3 uAcc; uniform vec3 uLime; uniform float uLit; uniform float uPath; uniform float uK; uniform float uDim; uniform float uHover; uniform float uIntro; uniform float uDesat; uniform float uDepth;
  varying float vA;
  ${DESAT}
  void main(){ vec3 c = mix(mix(uAcc, uLime, uPath * 0.2), uLime, uLit); float k = uK * (1.0 - uDim * 0.6) * (1.0 + uHover * 0.8 + uLit * 1.1) * uIntro * uDepth; gl_FragColor = vec4(desat(min(c * k * vA, vec3(1.6)), uDesat), 0.0); }
`;

const GLOW_VERT = /* glsl */ `
  attribute float aSize; attribute float aSeed; uniform float uTime; uniform float uPR; uniform float uIntro; varying float vA;
  void main(){ vec3 p = position; p.y += sin(uTime * 1.3 + aSeed * 20.0) * 0.06; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aSize * uPR * (0.9 + 0.2 * sin(uTime * 2.0 + aSeed * 9.0)); vA = uIntro; }
`;
const GLOW_FRAG = /* glsl */ `
  uniform vec3 uAcc; uniform vec3 uLime; uniform float uLit; uniform float uDim; uniform float uHover; uniform float uDesat; uniform float uDepth; varying float vA;
  ${DESAT}
  void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
    float core = smoothstep(0.3, 0.0, d); float halo = exp(-d * d * 5.0); float ring = smoothstep(0.06, 0.0, abs(d - 0.7)) * 0.5;
    vec3 c = mix(mix(uAcc, uLime, uLit), vec3(1.0), core * 0.5);
    gl_FragColor = vec4(desat(c * (core * 0.9 + halo * 0.35 + ring) * vA * uDepth * (1.0 - uDim * 0.6) * (1.0 + uHover * 0.4), uDesat), 0.0); }
`;

const CYL_FRAG = /* glsl */ `
  uniform vec3 uAcc; uniform vec3 uLime; uniform float uLit; uniform float uDim; uniform float uHover; uniform float uTime; uniform float uIntro; uniform float uDesat; uniform float uDepth;
  varying vec2 vUv; varying vec3 vN; varying vec3 vL;
  ${DESAT}
  void main(){
    vec3 acc = mix(uAcc, uLime, uLit * 0.8); float k = (1.0 - uDim * 0.6) * uIntro * uDepth;
    float side = 1.0 - abs(vN.y);
    // vidro: gradiente pela orientação da face em relação à câmera (aresta clara, miolo escuro)
    float facing = dot(normalize(vN.xz + 1e-4), normalize(vec2(0.7071, 0.7071)));
    float fres = pow(max(1.0 - abs(facing), 0.0), 2.5) * side;
    float hl = exp(-(((facing - 0.55) * 7.0) * ((facing - 0.55) * 7.0))) * side * 0.35;
    // três discos de banco (o ícone de DB), legíveis a 1×
    float disks = smoothstep(0.05, 0.0, abs(fract(vL.y * 2.15 + 0.5) - 0.5)) * side;
    float cap = step(0.5, vN.y) * (smoothstep(0.035, 0.0, abs(length(vL.xz) - 0.94)) + smoothstep(0.03, 0.0, abs(length(vL.xz) - 0.4)) * 0.5);
    vec3 em = acc * (fres * 0.42 + hl + disks * 0.42 + cap * 0.55 + 0.03) * k * (1.0 + uHover * 0.35);
    float a = (0.42 + fres * 0.3 + disks * 0.15) * uIntro;
    gl_FragColor = vec4(desat(min(em, vec3(0.8)), uDesat) + vec3(0.02, 0.06, 0.08) * a, a);
  }
`;
const READER_FRAG = /* glsl */ `
  uniform vec3 uAcc; uniform vec3 uLime; uniform float uLit; uniform float uTime; uniform float uIntro; uniform float uDim; uniform float uDesat; uniform float uDepth;
  varying vec2 vUv;
  ${DESAT}
  void main(){
    vec2 p = (vUv - 0.5) * 2.0; float r = length(p); float a = atan(p.y, p.x);
    float dash = step(0.45, fract(a / 6.2831 * 14.0 - uTime * 0.6)) * smoothstep(0.05, 0.0, abs(r - 0.62));
    float dot0 = smoothstep(0.14, 0.0, r) * (0.5 + 0.5 * sin(uTime * 2.4));
    vec3 c = mix(uAcc, uLime, uLit);
    gl_FragColor = vec4(desat(c * (dash * 0.75 + dot0 * 0.6) * uIntro * uDepth * (1.0 - uDim * 0.6), uDesat), 0.0);
  }
`;

/** Corte suave que preserva o matiz: o lima satura em lima, nunca em branco. */
const SOFTCLIP = {
  uniforms: { tDiffuse: { value: null as THREE.Texture | null } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){
      vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.0);
      float m = max(max(c.r, c.g), c.b);
      float knee = 0.78;
      if (m > knee) { float mm = knee + (1.0 - knee) * (1.0 - exp(-(m - knee) / (1.0 - knee))); c *= mm / m; }
      // um toque de branco só no pico, sem lavar o matiz
      float w = smoothstep(0.9, 1.0, m) * 0.12; c = mix(c, vec3(max(max(c.r, c.g), c.b)), w);
      // canvas transparente (pré-multiplicado): a luz soma sobre o fundo real do hero
      float a = clamp(max(max(c.r, c.g), c.b) * 1.6, 0.0, 1.0);
      gl_FragColor = vec4(c, a);
    }
  `,
};

/* ------------------------------------------------------------------- mount */

export async function mountStack(o: StackSceneOpts): Promise<StackScene | null> {
  THREE.ColorManagement.enabled = false;
  let reduced = o.reduced;
  /** Sem entrada animada (pôster já na tela, ou movimento reduzido): começa na pose de repouso. */
  const still = reduced || !o.intro;
  const coarse = o.coarse;
  let mode = o.mode;
  const canvas = o.probe?.canvas ?? document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  o.host.appendChild(canvas);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      context: o.probe?.gl,
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: o.lowGpu ? "low-power" : "high-performance",
      failIfMajorPerformanceCaveat: false,
    });
    if (!renderer.getContext()) throw new Error("no gl");
  } catch {
    canvas.remove();
    return null;
  }
  // perda de contexto em qualquer fase (inclusive durante as texturas em fatias): pausa,
  // avisa o wrapper (volta ao pôster e remonta) e faz a montagem em curso desistir
  let lost = false;
  let onLostLive: (() => void) | null = null;
  const onLost = (e: Event) => {
    e.preventDefault();
    if (lost) return;
    lost = true;
    onLostLive?.();
    o.onLost();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  const gone = () => o.isCancelled() || lost;
  /**
   * Teto de DPR 1,5 (o bloom e os 3 passes de tela cheia custam por pixel; a 2× o ganho de
   * nitidez não pagava o custo numa GPU integrada). O governador pode baixar a 1.
   */
  const dprMax = Math.min(window.devicePixelRatio || 1, 1.5);
  let dpr = dprMax;
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T): T => (disposables.push(x), x);
  let destroyed = false;
  const bail = () => {
    destroyed = true;
    canvas.removeEventListener("webglcontextlost", onLost);
    disposables.forEach((d) => d.dispose());
    renderer.dispose();
    // já perdido (WEBGL_lose_context indisponível): forçar de novo só gera aviso
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    canvas.remove();
    return null;
  };

  // fontes da textura (decorativas; o fallback serve se a mono não vier)
  try {
    await Promise.race([document.fonts.load(`600 20px ${o.font}`), new Promise((r) => setTimeout(r, 1200))]);
  } catch {
    /* segue com o fallback */
  }
  if (gone()) return bail();

  // texturas: geradas em fatias de ociosidade (não disputam com a primeira interação)
  const TEX = coarse ? 768 : 1024;
  const plates: PlateTex[] = [];
  for (let i = 0; i < 4; i++) {
    const p = await sliced(plateSteps(i, o.layers[i]!, TEX, o.font), gone);
    if (!p || gone()) return bail();
    plates.push(p);
  }
  await idle();
  if (gone()) return bail();

  const scene = new THREE.Scene();
  /** Etiquetas de borda: desenhadas depois do bloom (nítidas) e sem teste de profundidade. */
  const overlay = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  // MSAA no alvo do composer em telas de DPR baixo (arestas de 1 px não serrilham)
  // sem bloom (toque/GPU fraca) o alvo pode ser de 8 bits: metade da banda por passe
  const useBloom = !o.lowGpu;
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: useBloom ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: dpr < 1.5 ? 4 : 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  // bloom seletivo por luminância: o limiar alto deixa passar só o miolo dos feixes, as
  // bordas do vidro e os pulsos; a textura das placas fica nítida. No 1º quadro fica
  // desligado (os alvos do bloom alocam no quadro seguinte, numa tarefa separada).
  // limiar 0,84 / força 0,6: os cruzamentos do feixe com as placas não saturam em mancha
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), BLOOM, 0.45, 0.84);
  bloom.enabled = false;
  if (useBloom) composer.addPass(bloom);
  const overlayPass = new RenderPass(overlay, camera);
  overlayPass.clear = false;
  composer.addPass(overlayPass);
  const clip = new ShaderPass(SOFTCLIP);
  composer.addPass(clip);
  /** Resolução do brilho em px CSS (não em px do aparelho): o bloom é borrado de propósito. */
  let bloomScale = coarse ? 0.35 : 0.5;

  const flow: FlowUniforms = {
    uTime: { value: reduced ? 14.4 : 0 },
    uLitAmt: { value: 0 },
    uLitFloor: { value: 99 },
    uLitT: { value: 99 },
    uIntro: { value: still ? 1 : 0 },
    uCyan: { value: C.rain },
    uLime: { value: C.lime },
  };
  const time = flow.uTime;
  const pr = { value: dpr };

  type LayerRT = {
    grp: THREE.Group;
    /** Espelho do grupo na cena das etiquetas (segue a levitação). */
    og: THREE.Group;
    U: Record<string, { value: number | THREE.Color | THREE.Texture | null }> & {
      uDim: { value: number };
      uDesat: { value: number };
      uLit: { value: number };
      uPath: { value: number };
      uHover: { value: number };
      uIntro: { value: number };
      uDepth: { value: number };
    };
    base: number;
    lift: number;
    hover: number;
    dim: number;
    lit: number;
    path: number;
    desat: number;
    packets?: { im: THREE.InstancedMesh; seeds: [number, 0 | 1, number][] };
  };
  const layers: LayerRT[] = [];
  /** Abas de borda (tamanho-base em mundo): escalam para não cair abaixo de ~10 px na tela. */
  type Tab = { m: THREE.Mesh; w: number; h: number };
  const tabs: (Tab & { occ: { value: number }; alt?: Tab })[] = [];
  const rng = (() => {
    let s = 7;
    return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  })();
  const unitBox = track(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));

  for (let i = 0; i < o.layers.length; i++) {
    const L = o.layers[i]!;
    // uma camada por fatia de ociosidade: montar 4 de uma vez virava uma tarefa longa
    if (i > 0) {
      await idle();
      if (gone()) return bail();
    }
    const grp = new THREE.Group();
    grp.position.y = topY(i);
    scene.add(grp);
    const og = new THREE.Group();
    og.position.y = topY(i);
    overlay.add(og);
    const U = {
      uTime: time,
      uDim: { value: 0 },
      uDesat: { value: 0 },
      uLit: { value: 0 },
      uPath: { value: 0 },
      uHover: { value: 0 },
      uIntro: { value: still ? 1 : 0 },
      uDepth: { value: DEPTH[i]! },
      uLitAmt: flow.uLitAmt,
      uAcc: { value: ACCENTS[i]!.clone() },
      uLime: { value: C.lime },
      uGlass: { value: C.glass },
    };
    const ro = (4 - i) * 10;

    const tex = track(new THREE.CanvasTexture(plates[i]!.canvas));
    tex.flipY = false;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    const plateMat = track(
      new THREE.ShaderMaterial({
        vertexShader: PLATE_VERT,
        fragmentShader: PLATE_FRAG,
        transparent: true,
        depthWrite: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
        uniforms: {
          ...U,
          uTex: { value: tex },
          uScan: { value: L.id === "rag" ? 1 : 0 },
          // o que a placa de cima cobre: o raio até a câmera sobe GAP e anda GAP·cot(elev) em xz
          uAbove: { value: i > 0 ? 1 : 0 },
          uShift: { value: new THREE.Vector2(Math.sin(AZ), Math.cos(AZ)).multiplyScalar(GAP / Math.tan(ELEV)) },
        },
      }),
    );
    const plateGeo = track(new THREE.BoxGeometry(S, T, S));
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.y = -T / 2;
    plate.renderOrder = ro;
    grp.add(plate);

    const lineMat = (kk: number) =>
      track(
        new THREE.ShaderMaterial({
          vertexShader: LINE_VERT,
          fragmentShader: LINE_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { ...U, uK: { value: kk } },
        }),
      );
    const segs = (pts: number[], aa: number[], kk: number, order: number) => {
      const g = track(new THREE.BufferGeometry());
      g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      g.setAttribute("aA", new THREE.Float32BufferAttribute(aa, 1));
      const l = new THREE.LineSegments(g, lineMat(kk));
      l.renderOrder = order;
      grp.add(l);
      return l;
    };
    {
      const pts: number[] = [];
      const aa: number[] = [];
      const seg = (a: number[], b: number[], al = 1, bl = al) => {
        pts.push(...a, ...b);
        aa.push(al, bl);
      };
      // canto da frente (x = z = HALF): é onde o feixe central passa na tela e onde 3 arestas,
      // o chanfro e o poste somam luz aditiva (estourava num ponto quase branco). As linhas
      // que nascem nele entram com ~55 % e chegam ao brilho cheio a 0,4 de distância
      const front = (x: number, z: number) => x > 0 && z > 0;
      // arestas do vidro (topo forte, base fraca, verticais)
      const y0 = 0.003;
      const y1 = -T;
      const c4 = [
        [-HALF, -HALF],
        [HALF, -HALF],
        [HALF, HALF],
        [-HALF, HALF],
      ] as const;
      for (let q = 0; q < 4; q++) {
        const [ax, az] = c4[q]!;
        const [bx, bz] = c4[(q + 1) % 4]!;
        if (front(ax, az) || front(bx, bz)) {
          // parte a aresta do topo: rampa curta a partir do canto da frente
          const [fx, fz, ox, oz] = front(ax, az) ? [ax, az, bx, bz] : [bx, bz, ax, az];
          const r = 0.4 / Math.hypot(ox - fx, oz - fz);
          const mid = [fx + (ox - fx) * r, y0, fz + (oz - fz) * r];
          seg([fx, y0, fz], mid, 0.55, 1);
          seg(mid, [ox, y0, oz], 1);
        } else seg([ax, y0, az], [bx, y0, bz], 1);
        // aresta de baixo quase apagada (a laje escurece para baixo), verticais médias
        seg([ax, y1, az], [bx, y1, bz], 0.1);
        if (front(ax, az)) seg([ax, y0, az], [ax, y1, az], 0.45, 0.75);
        else seg([ax, y0, az], [ax, y1, az], 0.4);
      }
      // chanfro: um segundo fio logo abaixo do topo, nas duas faces da frente
      seg([HALF, -0.09, -HALF], [HALF, -0.09, HALF], 0.38, 0.22);
      seg([HALF, -0.09, HALF], [-HALF, -0.09, HALF], 0.22, 0.38);
      // moldura interna tracejada
      const inset = HALF - 0.45;
      const dash = 0.2;
      for (const [ax, az, bx, bz] of [
        [-inset, -inset, inset, -inset],
        [inset, -inset, inset, inset],
        [inset, inset, -inset, inset],
        [-inset, inset, -inset, -inset],
      ] as const) {
        const n = Math.floor(Math.hypot(bx - ax, bz - az) / dash);
        for (let s2 = 0; s2 < n; s2 += 2) {
          const t0 = s2 / n;
          const t1 = (s2 + 1) / n;
          seg([ax + (bx - ax) * t0, y0, az + (bz - az) * t0], [ax + (bx - ax) * t1, y0, az + (bz - az) * t1], 0.28);
        }
      }
      // postes curtos nos cantos
      for (const [x, z] of c4) {
        const f = front(x, z) ? 0.6 : 1;
        seg([x, 0, z], [x, 0.36, z], 0.8 * f);
        seg([x, 0.36, z], [x - Math.sign(x) * 0.32, 0.36, z], 0.5 * f);
        seg([x, 0.36, z], [x, 0.36, z - Math.sign(z) * 0.32], 0.5 * f);
      }
      segs(pts, aa, 1.15, ro + 1);
    }

    // aba inclinada da borda: fundo opaco, moldura ciano a 50 %, texto claro; lima quando acesa.
    // Uma malha só por camada, filha do grupo que levita (og): sobe junto com a placa.
    {
      // a placa de baixo, levitando, passa por cima desta aba: ela esmaece (até 30 %)
      const occ = { value: 0 };
      const makeTab = (label: string) => {
        const { canvas: tc, aspect } = tabCanvas(label, o.font);
        const t = track(new THREE.CanvasTexture(tc));
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        t.generateMipmaps = true;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        const r = edgeTabRect();
        let h = r.y1 - r.y0;
        let w = h * aspect;
        if (w > r.len) {
          h *= r.len / w;
          w = r.len;
        }
        const mat = track(
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            depthTest: false,
            uniforms: {
              map: { value: t },
              uIntro: U.uIntro,
              uDim: U.uDim,
              uLit: U.uLit,
              uLime: U.uLime,
              uHover: U.uHover,
              uDesat: U.uDesat,
              uCyan: { value: C.cyan },
              uOcc: occ,
            },
            vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: `uniform sampler2D map; uniform float uIntro; uniform float uDim; uniform float uLit; uniform vec3 uLime; uniform vec3 uCyan; uniform float uHover; uniform float uDesat; uniform float uOcc; varying vec2 vUv;
            void main(){ vec4 t = texture2D(map, vUv);
              vec3 bg = vec3(0.039, 0.047, 0.086);
              vec3 txt = mix(vec3(0.933, 0.941, 1.0), uLime, uLit);
              vec3 ln = mix(mix(bg, uCyan, 0.55 + uHover * 0.35), uLime, uLit);
              vec3 c = mix(mix(bg, ln, t.g), txt, t.r);
              float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, vec3(0.62, 0.86, 0.94) * l, uDesat * 0.5);
              // piso de contraste: esmaecida ou parcialmente coberta, a aba segue legível (≥ 3:1)
              float o = 1.0 - uOcc * 0.25;
              // pré-multiplicado: a aba esmaecida deixa ver a placa que passa por cima
              float a = max(0.9, max(t.r, t.g)) * uIntro * o;
              gl_FragColor = vec4(c * (1.0 - uDim * 0.12) * a, a); }`,
            blending: THREE.CustomBlending,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            blendSrcAlpha: THREE.OneFactor,
            blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
          }),
        );
        // geometria ancorada no canto de cima/esquerda: escalar (piso de legibilidade) não a
        // tira da aresta da placa
        const m = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h).translate(w / 2, -h / 2, 0)), mat);
        if (r.face === "right") {
          m.rotation.y = Math.PI / 2;
          m.position.set(HALF + 0.03, r.y1, r.u0);
        } else {
          m.position.set(r.u0, r.y1, HALF + 0.03);
        }
        m.renderOrder = ro;
        og.add(m);
        return { m, w, h };
      };
      // palco pequeno: o rótulo longo, limitado ao comprimento da aresta, perde a letra; a
      // versão curta (se houver) entra no lugar dele (ver sizeTabs)
      const alt = L.edgeShort ? makeTab(L.edgeShort) : undefined;
      if (alt) alt.m.visible = false;
      tabs.push({ ...makeTab(L.edge), occ, alt });
    }

    const blockMat = (pattern: number, bright = 1, waveAmp = 0, led = 0) =>
      track(
        new THREE.ShaderMaterial({
          vertexShader: BLOCK_VERT,
          fragmentShader: BLOCK_FRAG,
          transparent: true,
          depthWrite: true,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          blendSrcAlpha: THREE.OneFactor,
          blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
          uniforms: {
            ...U,
            uPattern: { value: pattern },
            uBright: { value: bright },
            uWaveAmp: { value: waveAmp },
            uLed: { value: C.violet },
            uLedAmt: { value: led },
          },
        }),
      );
    const inst = (list: number[][], mat: THREE.ShaderMaterial) => {
      const geo = track(unitBox.clone());
      geo.setAttribute(
        "aSeed",
        new THREE.InstancedBufferAttribute(
          new Float32Array(list.length).map(() => rng()),
          1,
        ),
      );
      const im = track(new THREE.InstancedMesh(geo, mat, list.length));
      const ob = new THREE.Object3D();
      list.forEach(([x, y, z, sx, sy, sz, ry = 0], k) => {
        ob.position.set(x!, y!, z!);
        ob.scale.set(sx!, sy!, sz!);
        ob.rotation.set(0, ry, 0);
        ob.updateMatrix();
        im.setMatrixAt(k, ob.matrix);
      });
      im.renderOrder = ro + 2;
      im.frustumCulled = false;
      grp.add(im);
      return im;
    };
    const glow = (pts: number[][], sizes: number[]) => {
      const g = track(new THREE.BufferGeometry());
      g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
      g.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
      g.setAttribute(
        "aSeed",
        new THREE.Float32BufferAttribute(
          pts.map(() => rng()),
          1,
        ),
      );
      const p = new THREE.Points(
        g,
        track(
          new THREE.ShaderMaterial({
            vertexShader: GLOW_VERT,
            fragmentShader: GLOW_FRAG,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { ...U, uPR: pr },
          }),
        ),
      );
      p.renderOrder = ro + 5;
      p.frustumCulled = false;
      grp.add(p);
    };
    const pts = plates[i]!.points;
    const lrt: LayerRT = { grp, og, U, base: topY(i), lift: 0, hover: 0, dim: 0, lit: 0, path: 0, desat: 0 };

    // pontos de entrada/saída: onde cada coluna de luz fura o vidro (em cima e embaixo)
    glow(
      [...BEAMS.map(([x, z]) => [x, 0.03, z]), ...BEAMS.map(([x, z]) => [x, -T - 0.02, z])],
      [...BEAMS.map((_, k) => (k === 0 ? 8 : k < 5 ? 6.5 : 5.5)), ...BEAMS.map((_, k) => (k === 0 ? 5.5 : k < 5 ? 4.5 : 4))],
    );

    if (L.id === "agents") {
      // os 7 agentes ficam na textura (anel + abreviação mono, legível a 1×): em 3D só o
      // orquestrador, uma base larga com matriz e um tampo com anel e LED violeta
      inst([[0, 0, 0, 1.06, 0.36, 1.06, Math.PI / 4]], blockMat(1, 0.95));
      inst([[0, 0.36, 0, 0.6, 0.18, 0.6, Math.PI / 4]], blockMat(4, 1.05, 0, 1.4));
      glow([[0, 1.05, 0]], [16]);
    } else if (L.id === "mcp") {
      inst(
        (pts.chips ?? []).map(([x, z]) => [x, 0, z, 1.22, 0.32, 1.22]),
        blockMat(3, 0.95, 0, 1),
      );
      inst(
        (pts.ports ?? []).map(([x, z]) => [x, 0, z, 0.92, 0.14, 0.42]),
        blockMat(2, 0.7),
      );
      const pk: number[][] = [];
      for (let k = 0; k < 14; k++) pk.push([0, 0, 0, 0.2, 0.07, 0.07]);
      lrt.packets = { im: inst(pk, blockMat(0, 2.0)), seeds: pk.map(() => [rng(), rng() < 0.5 ? 0 : 1, 0.5 + rng() * 0.6] as [number, 0 | 1, number]) };
      glow(
        (pts.chips ?? []).map(([x, z]) => [x, 0.7, z]),
        [14, 16, 14],
      );
    } else if (L.id === "memory") {
      inst(
        (pts.dimms ?? []).map(([x, z]) => [x, 0, z, 3.9, 0.18, 0.42]),
        blockMat(1, 0.92),
      );
      const [fx, fz] = (pts.fts ?? [[2.7, -2.6]])[0]!;
      const cylGeo = track(new THREE.CylinderGeometry(1.0, 1.0, 1.4, 64, 1, false));
      const cyl = new THREE.Mesh(
        cylGeo,
        track(
          new THREE.ShaderMaterial({
            vertexShader: PLATE_VERT,
            fragmentShader: CYL_FRAG,
            transparent: true,
            depthWrite: true,
            blending: THREE.CustomBlending,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            blendSrcAlpha: THREE.OneFactor,
            blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
            uniforms: { ...U },
          }),
        ),
      );
      cyl.position.set(fx, 0.7, fz);
      cyl.renderOrder = ro + 3;
      grp.add(cyl);
      const edges = track(new THREE.EdgesGeometry(cylGeo, 30));
      edges.setAttribute("aA", new THREE.Float32BufferAttribute(new Array(edges.getAttribute("position").count).fill(0.7), 1));
      const el = new THREE.LineSegments(edges, lineMat(0.9));
      el.position.copy(cyl.position);
      el.renderOrder = ro + 4;
      grp.add(el);
      const reader = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.0, 2.0)),
        track(
          new THREE.ShaderMaterial({
            vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: READER_FRAG,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { ...U },
          }),
        ),
      );
      reader.rotation.x = -Math.PI / 2;
      reader.position.set(fx, 1.41, fz);
      reader.renderOrder = ro + 5;
      grp.add(reader);
    } else {
      // postings em 3D: colunas finas sobre a faixa do índice (ondulam com a varredura)
      const [px, pz] = (pts.postings ?? [[-2.4, -2.9]])[0]!;
      const list: number[][] = [];
      for (let j = 0; j < 4; j++) for (let q = 0; q < 16; q++) list.push([px - 1.55 + q * 0.2, 0, pz - 0.9 + j * 0.6, 0.08, 0.05 + rng() * 0.16, 0.08]);
      inst(list, blockMat(0, 0.85, 1));
      // top-k: 3 blocos realçados
      inst(
        (pts.topk ?? []).map(([x, z]) => [x, 0, z, 2.1, 0.24, 0.36]),
        blockMat(1, 1.15),
      );
    }
    layers.push(lrt);
  }
  await idle();
  if (gone()) return bail();

  // pilares tracejados entre as placas
  {
    const p: number[] = [];
    const top = topY(0);
    const bot = topY(3) - T;
    for (const [x, z] of [
      [-HALF, -HALF],
      [HALF, -HALF],
      [HALF, HALF],
      [-HALF, HALF],
    ] as const)
      for (let y = bot; y < top; y += 0.26) p.push(x, y, z, x, Math.min(y + 0.1, top), z);
    const g = track(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("aA", new THREE.Float32BufferAttribute(new Array(p.length / 3).fill(0.2), 1));
    const l = new THREE.LineSegments(
      g,
      track(
        new THREE.ShaderMaterial({
          vertexShader: LINE_VERT,
          fragmentShader: LINE_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uAcc: { value: C.glass },
            uLime: { value: C.lime },
            uLit: { value: 0 },
            uPath: { value: 0 },
            uK: { value: 1 },
            uDim: { value: 0 },
            uHover: { value: 0 },
            uIntro: flow.uIntro,
            uDesat: { value: 0 },
            uDepth: { value: 1 },
          },
        }),
      ),
    );
    l.renderOrder = 1;
    scene.add(l);
  }

  // chão: brilho, grade e anéis
  {
    const m = new THREE.Mesh(
      track(new THREE.PlaneGeometry(26, 26)),
      track(
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { uIntro: flow.uIntro },
          vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `varying vec2 vUv; uniform float uIntro; void main(){ vec2 p = (vUv - 0.5) * 2.0; float d = length(p);
            float glow = exp(-d * d * 9.0) * 0.045; vec2 g = abs(fract(p * 13.0) - 0.5); float grid = (1.0 - smoothstep(0.0, 0.04, min(g.x, g.y))) * exp(-d * d * 6.0) * 0.05;
            float ring = smoothstep(0.006, 0.0, abs(d - 0.52)) * 0.1 + smoothstep(0.004, 0.0, abs(d - 0.62)) * 0.05;
            gl_FragColor = vec4(vec3(0.17, 0.85, 1.0) * (glow + grid + ring) * uIntro, 0.0); }`,
        }),
      ),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = topY(3) - 1.4;
    m.renderOrder = 0;
    scene.add(m);
  }

  // colunas de luz, tronco, anéis e chuva
  const atlasTex = track(new THREE.CanvasTexture(glyphAtlas(o.font)));
  atlasTex.generateMipmaps = true;
  atlasTex.minFilter = THREE.LinearMipmapLinearFilter;
  const platesY = new THREE.Vector4(topY(0) - T / 2, topY(1) - T / 2, topY(2) - T / 2, topY(3) - T / 2);
  const rainDensity = (m: StageMode) => (o.lowGpu || m === "narrow" ? 0.5 : 1);
  const rain = buildRain({ atlas: atlasTex, flow, plates: platesY });
  rain.setDensity(rainDensity(mode));
  for (const ob of rain.objects) {
    scene.add(ob);
    const mesh = ob as THREE.Mesh;
    if (mesh.geometry) track(mesh.geometry);
    if (mesh.material) track(mesh.material as THREE.Material);
  }

  /* ---------------------------------------------------------- câmera e tamanho */
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  let W = 1;
  let H = 1;
  let fit: Fit = fitFrame(mode);
  let eff: Fit = fit;
  const cam: Cam = { az: AZ, el: ELEV };
  function placeCamera() {
    cam.az = AZ + (reduced ? 0 : par.x * 0.06 + Math.sin(time.value * 0.13) * 0.012);
    cam.el = ELEV + (reduced ? 0 : par.y * 0.035);
    const ce = Math.cos(cam.el);
    camera.position.set(ce * Math.sin(cam.az) * 60, Math.sin(cam.el) * 60, ce * Math.cos(cam.az) * 60);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }
  function frustum() {
    fit = fitFrame(mode);
    // se a caixa real fugir do aspecto nominal, alarga na horizontal (sem distorcer)
    const want = FRAMES[mode].aspect;
    const real = W / Math.max(1, H);
    const cx = (fit.left + fit.right) / 2;
    const hw = ((fit.right - fit.left) / 2) * (real / want);
    eff = { left: cx - hw, right: cx + hw, top: fit.top, bottom: fit.bottom };
    camera.left = eff.left;
    camera.right = eff.right;
    camera.top = eff.top;
    camera.bottom = eff.bottom;
    camera.updateProjectionMatrix();
  }
  function resize() {
    W = Math.max(1, o.host.clientWidth);
    H = Math.max(1, o.host.clientHeight);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(dpr);
    composer.setSize(W, H);
    // o composer passa px do aparelho e o passe divide por 2; aqui vale a escala em px CSS
    bloom.setSize(Math.max(128, Math.round(W * bloomScale * 2)), Math.max(128, Math.round(H * bloomScale * 2)));
    frustum();
    pr.value = dpr * Math.min(1.2, Math.max(0.6, W / 600));
    sizeTabs();
    needs = true;
  }
  /**
   * Abas de borda: o texto (≈ 0,5 da altura da aba) nunca fica abaixo de ~11–12 px CSS, também
   * no palco estreito (< 640 px): são a leitura principal da pilha onde não há hover.
   */
  function sizeTabs() {
    const pxPerUnit = H / Math.max(1e-3, eff.top - eff.bottom);
    // palco estreito (celular): piso de 12 px no texto; no largo, 14 (a aba é a leitura da
    // camada no repouso e, inclinada, perde altura de x); o comprimento nunca passa do
    // canto da frente da placa
    const floor = mode === "wide" ? 14 : 12;
    const scaleOf = (t: Tab) => {
      const textPx = t.h * 0.5 * pxPerUnit * Math.cos(ELEV);
      const want = Math.min(1.9, Math.max(1, floor / Math.max(1e-3, textPx)));
      const sc = Math.max(1, Math.min(want, 9.3 / t.w));
      return { want, sc, px: textPx * sc };
    };
    for (const t of tabs) {
      const full = scaleOf(t);
      // a aresta limita o rótulo longo a menos de ~80 % do piso (no palco largo, de ~1280 px de
      // janela para baixo: "Sistema Multiagente" a ~9–11 px): vai o curto, na letra cheia
      const useAlt = !!t.alt && full.px < floor * 0.8;
      t.m.visible = !useAlt;
      if (t.alt) t.alt.m.visible = useAlt;
      const cur = useAlt && t.alt ? t.alt : t;
      const { sc } = useAlt && t.alt ? scaleOf(t.alt) : full;
      cur.m.scale.set(sc, sc, 1);
    }
  }

  /* ---------------------------------------------------------------- estado */
  let hovered = -1;
  let litIdx = -1;
  let paused = reduced;
  let visible = true;
  let scrolling = false;
  let needs = true;
  let raf = 0;
  let last = performance.now();
  const t0 = performance.now();
  let introT = still ? 9 : 0;
  let frames = 0;
  const lastA = new Float64Array(12).fill(-1);
  const curA = new Float64Array(12);
  const liftsBuf = new Float64Array(4);
  const pktOb = new THREE.Object3D();

  function tick(now: number) {
    // o carimbo do rAF pode ser anterior a um performance.now() lido no mesmo quadro (setX):
    // dt negativo com o amortecimento "instantâneo" do movimento reduzido explodiria
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    // com movimento reduzido a cena começa parada; "animar" (escolha explícita) liga o relógio
    const animate = !paused;
    if (animate) time.value += dt;
    introT = reduced ? 9 : Math.max(introT, (now - t0) / 1000);
    const kk = reduced ? 1e3 : 1;
    par.x = damp(par.x, par.tx, 3, dt);
    par.y = damp(par.y, par.ty, 3, dt);
    flow.uLitAmt.value = damp(flow.uLitAmt.value, litIdx >= 0 ? 1 : 0, 4 * kk, dt);
    if (litIdx >= 0) flow.uLitFloor.value = topY(litIdx) + 0.05 + (layers[litIdx]?.lift ?? 0);
    flow.uIntro.value = reduced ? 1 : Math.min(1, Math.max(0, (introT - 0.8) / 1.0));
    // camada acesa: o bloom recua para metade (o lima tem mais luminância que o ciano e,
    // na mesma força, borraria o miolo da placa acesa); a aresta e os pulsos seguem brilhando
    bloom.strength = damp(bloom.strength, litIdx >= 0 ? BLOOM * 0.5 : BLOOM, 4 * kk, dt);
    if (litIdx >= 0) flow.uLitT.value += dt * (reduced ? 0 : 1);
    for (let i = 0; i < layers.length; i++) {
      const ly = layers[i]!;
      const intro = reduced ? 1 : Math.min(1, Math.max(0, (introT - 0.1 - (3 - i) * 0.14) / 0.85));
      const ei = 1 - Math.pow(1 - intro, 3);
      ly.U.uIntro.value = ei;
      const hov = hovered === i ? 1 : 0;
      const lit = litIdx === i ? 1 : 0;
      const onPath = litIdx >= 0 && i < litIdx ? 1 : 0;
      ly.hover = damp(ly.hover, hov, 8 * kk, dt);
      ly.U.uHover.value = ly.hover;
      const dimT = (hovered >= 0 && !hov && litIdx !== i ? 1 : 0) + (litIdx >= 0 && i > litIdx && !hov ? 0.6 : 0);
      ly.dim = damp(ly.dim, Math.min(1, dimT), 6 * kk, dt);
      ly.U.uDim.value = ly.dim;
      ly.lit = damp(ly.lit, lit, 5 * kk, dt);
      ly.U.uLit.value = ly.lit;
      ly.U.uDepth.value = DEPTH[i]! + (1 - DEPTH[i]!) * Math.max(ly.hover, ly.lit);
      ly.path = damp(ly.path, onPath, 5 * kk, dt);
      ly.U.uPath.value = ly.path;
      // com uma camada acesa, as outras perdem cor (o lima fica sozinho como acento)
      ly.desat = damp(ly.desat, litIdx >= 0 && !lit ? 1 : 0, 5 * kk, dt);
      ly.U.uDesat.value = ly.desat;
      rain.rings[i]!.value = Math.max(ly.lit, ly.path * 0.8) * flow.uLitAmt.value;
      rain.lands[i]!.value = ly.lit * flow.uLitAmt.value;
      ly.lift = damp(ly.lift, (hov ? HOVER_LIFT : 0) + (lit ? LIT_LIFT : 0), 7 * kk, dt);
      ly.grp.position.y = ly.base + ly.lift + (1 - ei) * 2.2 + (animate && !reduced ? Math.sin(time.value * 0.8 + i * 1.3) * 0.04 : 0);
      ly.og.position.y = ly.grp.position.y;
      rain.ringMeshes[i]!.position.y = ly.grp.position.y + 0.012;
      if (ly.packets) {
        const { im, seeds } = ly.packets;
        const ob = pktOb;
        for (let k = 0; k < seeds.length; k++) {
          const [s0, r, sp] = seeds[k]!;
          const u = (s0 + time.value * 0.09 * sp * (1 + flow.uLitAmt.value * 2)) % 1;
          const x = r ? 4.05 - u * 8.1 : -4.05 + u * 8.1;
          ob.position.set(x, 0, RAILS[r]! + (r ? 0.06 : 0));
          ob.scale.set(0.22, 0.07, 0.07);
          ob.updateMatrix();
          im.setMatrixAt(k, ob.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
      }
    }
    // a placa de baixo levitando cobre a aba da de cima: a aba esmaece junto com o lift
    for (let i = 0; i < tabs.length; i++) {
      const below = layers[i + 1];
      const lift = below ? below.lift : 0;
      tabs[i]!.occ.value = Math.min(1, Math.max(0, (lift - 0.15) / 0.6));
    }
    placeCamera();
    composer.render();
    frames++;
    // guias do overlay: só reescreve o SVG quando alguma âncora anda mais de ~0,5 px
    // (buffers reaproveitados: nada é alocado por quadro)
    for (let q = 0; q < 4; q++) liftsBuf[q] = layers[q] ? layers[q]!.grp.position.y - layers[q]!.base : 0;
    anchorsInto(curA, eff, cam, liftsBuf);
    const epsX = 0.5 / W;
    const epsY = 0.5 / H;
    let moved = false;
    for (let q = 0; q < 12; q++) {
      if (Math.abs(curA[q]! - lastA[q]!) > (q % 2 ? epsY : epsX)) {
        moved = true;
        break;
      }
    }
    if (moved) {
      lastA.set(curA);
      o.onAnchors({
        corners: [0, 1, 2, 3].map((q) => [curA[q * 2]!, curA[q * 2 + 1]!] as [number, number]),
        bracket: [
          [curA[8]!, curA[9]!],
          [curA[10]!, curA[11]!],
        ],
      });
    }
    needs = false;
  }

  function settling(): boolean {
    if (Math.abs(par.x - par.tx) + Math.abs(par.y - par.ty) > 0.002) return true;
    if (Math.abs(flow.uLitAmt.value - (litIdx >= 0 ? 1 : 0)) > 0.005) return true;
    if (layers.some((l, i) => Math.abs(l.desat - (litIdx >= 0 && litIdx !== i ? 1 : 0)) > 0.005)) return true;
    return layers.some((l, i) => {
      const target = (hovered === i ? HOVER_LIFT : 0) + (litIdx === i ? LIT_LIFT : 0);
      return (
        Math.abs(l.lift - target) > 0.002 ||
        Math.abs(l.hover - (hovered === i ? 1 : 0)) > 0.005 ||
        Math.abs(l.dim - Math.min(1, (hovered >= 0 && hovered !== i && litIdx !== i ? 1 : 0) + (litIdx >= 0 && i > litIdx && hovered !== i ? 0.6 : 0))) > 0.005
      );
    });
  }

  /*
   * Governador de quadros: média móvel do intervalo entre quadros desenhados. Acima de
   * 20 ms, baixa o DPR (1,5 → 1, só no desktop, na ociosidade) e a resolução do bloom; acima
   * de 28 ms já no piso, passa a 30 fps. Tetos por tempo (não por quadro: em tela de 120 Hz
   * "um sim, outro não" ainda dava 60): 60 fps com interação, 24 fps em repouso (20 em GPU
   * fraca/toque).
   */
  let avg = 16.7;
  let samples = 0;
  let lastDraw = 0;
  let half = false;
  let cooldown = 0;
  let resizing = false;
  function govern(now: number) {
    if (lastDraw) {
      const d = Math.min(100, now - lastDraw);
      avg += (d - avg) * 0.05;
      samples++;
    }
    lastDraw = now;
    if (samples < 60 || now < cooldown || resizing) return;
    // o teto de repouso não conta como lentidão
    const slow = avg > (restCap ? 1000 / REST_FPS + 10 : 20);
    if (!slow) return;
    // GPU fraca/toque: trocar o DPR realoca o buffer de desenho numa chamada síncrona (uma
    // tarefa longa de centenas de ms no celular, bem quando a pessoa rola ou toca); lá só o
    // ritmo cai. No desktop o DPR desce, mas a realocação espera a ociosidade.
    if (dpr > 1.01 && !o.lowGpu) {
      resizing = true;
      const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
      const apply = () => {
        resizing = false;
        if (destroyed || lost) return;
        dpr = 1;
        bloomScale = Math.min(bloomScale, 0.35);
        renderer.setPixelRatio(dpr);
        resize();
        kick();
      };
      if (w.requestIdleCallback) w.requestIdleCallback(apply, { timeout: 2000 });
      else setTimeout(apply, 200);
    } else if (avg > (restCap ? 1000 / REST_FPS + 20 : 28)) half = true;
    samples = 0;
    avg = 16.7;
    cooldown = now + 1500;
  }
  let restCap = false;
  let live = false;
  /** Repouso: só a chuva anda; 24 fps bastam (20 em GPU fraca/toque) e poupam bateria. */
  const REST_FPS = o.lowGpu ? 20 : 24;
  let prevDraw = 0;
  function frame(now: number) {
    raf = 0;
    // fora da tela, aba oculta ou rolando: dorme até um setX() pedir quadro. Antes de
    // `live` (texturas e programas ainda subindo em fatias) nenhum quadro sai: o 1º
    // callback do ResizeObserver desenhava a cena inteira e compilava tudo de uma vez
    if (destroyed || lost || !live || !visible || document.hidden || scrolling) return;
    const busy = needs || settling() || (!reduced && introT < 2.4) || (litIdx >= 0 && flow.uLitT.value < 1.7);
    const active = !paused || busy;
    if (!active) {
      last = now;
      lastDraw = 0;
      return;
    }
    restCap = !busy && hovered < 0 && litIdx < 0;
    // GPU fraca/toque: 60 fps só com a pessoa interagindo; a entrada e as transições sem
    // interação ficam em 30 (o celular não gasta a GPU inteira logo depois do load)
    const calm = o.lowGpu && hovered < 0 && litIdx < 0;
    const fps = restCap ? REST_FPS : half || calm ? 30 : 60;
    // tolerância de 3 ms: o carimbo do rAF oscila em volta do período da tela
    if (now - prevDraw >= 1000 / fps - 3) {
      prevDraw = now;
      tick(now);
      govern(now);
    }
    raf = requestAnimationFrame(frame);
  }
  function kick() {
    needs = true;
    // fora da tela ou aba oculta: nenhum rAF é agendado (resize, hover e afins só marcam
    // `needs`); setVisible(true) / visibilitychange chamam kick() de novo
    if (!raf && !destroyed && live && visible && !document.hidden && !scrolling) raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(() => {
    resize();
    kick();
  });
  ro.observe(o.host);
  const onVis = () => {
    if (!document.hidden) {
      last = performance.now();
      kick();
    }
  };
  document.addEventListener("visibilitychange", onVis);
  onLostLive = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    visible = false;
  };

  resize();
  // sobe as texturas para a GPU uma por ociosidade e compila os shaders em paralelo
  // (KHR_parallel_shader_compile): o primeiro quadro não vira uma tarefa longa
  for (const t of disposables) {
    if (t instanceof THREE.Texture) {
      await idle();
      if (gone()) {
        destroyAll();
        return null;
      }
      renderer.initTexture(t);
      // texturas estáticas (nunca mais needsUpdate; a troca de idioma remonta a cena):
      // o canvas de origem solta a memória da CPU (~16 MB nas 4 placas + atlas + abas)
      const img = t.image as HTMLCanvasElement | undefined;
      if (img && "getContext" in img) img.width = img.height = 0;
    }
  }
  try {
    // os passes de pós (bloom, corte suave) também, senão compilam no 1º quadro
    const warm = new THREE.Scene();
    const wq = new THREE.PlaneGeometry(1, 1);
    const bp = bloom as unknown as {
      materialHighPassFilter: THREE.Material;
      separableBlurMaterials: THREE.Material[];
      compositeMaterial: THREE.Material;
      blendMaterial: THREE.Material;
    };
    const post = [...(useBloom ? [bp.materialHighPassFilter, ...bp.separableBlurMaterials, bp.compositeMaterial, bp.blendMaterial] : []), clip.material];
    for (const m of post) {
      if (!m) continue;
      const q = new THREE.Mesh(wq, m);
      q.frustumCulled = false;
      warm.add(q);
    }
    // Um programa por fatia de ociosidade: compile(objeto, câmera, cena) monta só o programa
    // daquele objeto e getUniforms() força o link na mesma fatia. Compilar a cena inteira de
    // uma vez (compileAsync) deixava o link de ~40 programas para o 1º uso: uma tarefa de
    // 0,5–1 s com CPU 4× (SwiftShader e GPUs sem compilação paralela de verdade).
    for (const root of [scene, overlay, warm]) {
      const objs: THREE.Object3D[] = [];
      root.traverse((ob) => {
        if ((ob as THREE.Mesh).material) objs.push(ob);
      });
      for (const ob of objs) {
        await idle();
        if (gone()) break;
        renderer.compile(ob, camera, root);
        const m = (ob as THREE.Mesh).material as THREE.Material;
        (renderer.properties.get(m) as { currentProgram?: { getUniforms(): unknown } }).currentProgram?.getUniforms();
      }
      if (gone()) break;
    }
    wq.dispose();
  } catch {
    /* compila sob demanda */
  }
  if (gone() || renderer.getContext().isContextLost()) {
    destroyAll();
    return null;
  }
  // 1º quadro sem bloom; o bloom (e a alocação dos alvos dele) entra numa tarefa seguinte
  tick(performance.now());
  await idle();
  if (gone() || renderer.getContext().isContextLost()) {
    destroyAll();
    return null;
  }
  bloom.enabled = useBloom;
  live = true;
  o.onReady();
  kick();

  function destroyAll() {
    if (destroyed) return;
    destroyed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    canvas.removeEventListener("webglcontextlost", onLost);
    disposables.forEach((d) => d.dispose());
    bloom.dispose();
    clip.dispose();
    overlayPass.dispose();
    composer.dispose();
    rt.dispose();
    renderer.dispose();
    // já perdido (WEBGL_lose_context indisponível): forçar de novo só gera aviso
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    canvas.remove();
  }

  return {
    destroy: destroyAll,
    setHover(i) {
      if (hovered === i) return;
      hovered = i;
      kick();
    },
    setLit(i) {
      if (litIdx === i) return;
      litIdx = i;
      // relógio do pulso de ida e volta (consulta ↓ até a camada, contexto ↑ de volta)
      flow.uLitT.value = reduced ? 99 : 0;
      kick();
    },
    setPaused(p) {
      paused = p;
      last = performance.now();
      kick();
    },
    setVisible(v) {
      visible = v;
      if (v) {
        last = performance.now();
        kick();
      }
    },
    setScrolling(s) {
      scrolling = s;
      if (!s) {
        last = performance.now();
        kick();
      }
    },
    setMode(m) {
      if (m === mode) return;
      mode = m;
      rain.setDensity(rainDensity(m));
      frustum();
      sizeTabs();
      kick();
    },
    setReduced(r) {
      if (r === reduced) return;
      reduced = r;
      if (r) {
        par.tx = par.ty = par.x = par.y = 0;
        introT = 9;
      }
      kick();
    },
    setPointer(nx, ny, inside) {
      if (reduced) return;
      par.tx = inside ? nx : 0;
      par.ty = inside ? ny : 0;
      kick();
    },
    pick(fx, fy, hov = -1) {
      // pose de repouso + histerese da camada em hover (sem cintilação na borda)
      return pickLayer(mode, eff, fx, fy, cam, hov);
    },
    frames() {
      return frames;
    },
    snapshot() {
      tick(performance.now());
      return canvas.toDataURL("image/png");
    },
  };
}
