import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { Damp, hexToRgb, neighborsOf, pickNearest, showTooltip, ZOOM_MAX, ZOOM_MAX_EXPLORE, ZOOM_MIN, type GraphEngine, type GraphEngineOptions } from "./graph-engine";
import type { GraphNode } from "./graph-data";
import { createZoomInput } from "./graph-zoom";
import { factParts } from "@/lib/map/fact-title";

/*
 * Grafo 3D em three.js puro. Nós = Points com shader de brilho aditivo
 * (núcleo + halo), arestas = LineSegments com cor por tipo, partículas
 * percorrendo as arestas no vertex shader, poeira de fundo, névoa por
 * profundidade calculada no shader e UnrealBloomPass no desktop.
 * Destaque vindo do graph-bus: nós em lima pulsando, resto esmaecido, o
 * grafo desliza até o ponto de foco (o nó clicado ou o centróide dos acesos)
 * ficar no centro da área livre e passa a girar em volta dele.
 */

const NODE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScale;
  uniform float uDim;
  uniform float uIntro;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uPulse;
  uniform float uLitK;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aLit;
  attribute float aHover;
  attribute float aSeed;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vLit;
  void main() {
    float intro = 1.0 - pow(1.0 - uIntro, 3.0);
    vec3 p = position * (1.0 + (1.0 - intro) * (2.2 + aSeed * 2.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float depth = -mv.z;
    float pulse = 0.5 + 0.5 * sin(uTime * 5.0 + aSeed * 6.2831);
    float breathe = 1.0 + 0.10 * sin(uTime * 1.4 + aSeed * 31.0) * uPulse;
    // uLitK < 1: muitos nós acesos (busca do explorar): ponto menor, núcleo branco e anel lima.
    float s = aSize * breathe * (1.0 + aLit * uLitK * (2.4 + 1.0 * pulse * uPulse) + aHover * 1.6);
    gl_PointSize = min(s * uScale * uPixelRatio / depth, 44.0 * uPixelRatio);
    gl_Position = projectionMatrix * mv;
    vec3 lime = vec3(0.776, 1.0, 0.239);
    vColor = mix(aColor, lime, clamp(aLit * 1.4 * uLitK, 0.0, 1.0));
    vColor = mix(vColor, vec3(1.0), aHover * 0.5);
    float fog = smoothstep(uFogFar, uFogNear, depth);
    vAlpha = mix(0.22, 1.0, fog) * intro * (1.0 - uDim * 0.8 * (1.0 - clamp(aLit * 2.0, 0.0, 1.0)));
    // Colado na câmera (foco de perto), o ponto viraria um borrão: some aos poucos.
    vAlpha *= smoothstep(1.0, 4.5, depth);
    vLit = aLit;
  }
`;

const NODE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vLit;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    // Núcleo quase branco + halo na cor do tipo (o bloom tem onde agir).
    float core = smoothstep(0.32, 0.0, d);
    float halo = exp(-d * d * 3.2);
    float ring = smoothstep(0.07, 0.0, abs(d - 0.72)) * vLit;
    vec3 c = mix(vColor, vec3(1.0), core * 0.8);
    float a = (core + halo * 0.8 + ring * 0.9) * vAlpha;
    gl_FragColor = vec4(c * (core * 1.6 + halo * 1.1 + ring), a);
  }
`;

const EDGE_VERT = /* glsl */ `
  uniform float uDim;
  uniform float uLitA;
  uniform float uBoost;
  uniform float uIntro;
  uniform float uFogNear;
  uniform float uFogFar;
  attribute vec3 aColor;
  attribute float aLit;
  attribute float aSeed;
  attribute float aSame;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float intro = 1.0 - pow(1.0 - uIntro, 3.0);
    vec3 p = position * (1.0 + (1.0 - intro) * (2.2 + aSeed * 2.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float fog = smoothstep(uFogFar, uFogNear, -mv.z);
    vec3 lime = vec3(0.776, 1.0, 0.239);
    // uLitA < 1: destaque em repouso (terminal fechado), a trilha vira memória discreta.
    float l = aLit * uLitA;
    vColor = mix(aColor, lime, l);
    // Mesmo tipo: fio visível (desenha o grupo). Entre tipos: só um sussurro.
    float base = mix(0.004 + 0.016 * fog, 0.03 + 0.13 * fog, aSame);
    vAlpha = (base * uBoost + l * 0.6) * intro * (1.0 - uDim * 0.8 * (1.0 - aLit));
  }
`;

const EDGE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(vColor, vAlpha);
  }
`;

const FLOW_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uIntro;
  uniform float uDim;
  uniform float uFogNear;
  uniform float uFogFar;
  attribute vec3 aStart;
  attribute vec3 aEnd;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aLit;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float t = fract(uTime * aSpeed * (1.0 + aLit * 1.5) + aPhase);
    vec3 p = mix(aStart, aEnd, t);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float depth = -mv.z;
    // Teto: perto da câmera (zoom), a partícula viraria um borrão do tamanho da tela.
    gl_PointSize = min((2.8 + aLit * 3.2) * 24.0 * uPixelRatio / max(depth, 0.001), 16.0 * uPixelRatio);
    gl_Position = projectionMatrix * mv;
    float fog = smoothstep(uFogFar, uFogNear, depth);
    vec3 lime = vec3(0.776, 1.0, 0.239);
    vec3 cyan = vec3(0.17, 0.9, 1.0);
    vColor = mix(mix(aColor, cyan, 0.45), lime, aLit);
    vAlpha = sin(t * 3.14159) * mix(0.15, 0.95, fog) * smoothstep(0.7, 1.0, uIntro) * (1.0 - uDim * 0.8 * (1.0 - aLit)) * smoothstep(1.5, 5.0, depth);
  }
`;

const FLOW_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = exp(-d * d * 4.0) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), smoothstep(0.35, 0.0, d) * 0.6) * 1.6, a);
  }
`;

const DUST_VERT = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uTime;
  attribute float aSeed;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float depth = max(0.001, -mv.z);
    // Com zoom a câmera chega perto da poeira: sem teto, cada grão vira um borrão.
    gl_PointSize = min((0.8 + aSeed * 1.6) * uPixelRatio * 22.0 / depth, 3.5 * uPixelRatio);
    gl_Position = projectionMatrix * mv;
    vColor = aColor;
    vAlpha = (0.25 + 0.35 * (0.5 + 0.5 * sin(uTime * (0.6 + aSeed) + aSeed * 40.0))) * smoothstep(3.0, 14.0, depth);
  }
`;

const DUST_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.0, d) * vAlpha;
    gl_FragColor = vec4(vColor, a);
  }
`;

const PATH_VERT = /* glsl */ `
  uniform float uPath;
  varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vA = uPath;
  }
`;

const PATH_FRAG = /* glsl */ `
  varying float vA;
  void main() {
    gl_FragColor = vec4(0.776, 1.0, 0.239, 0.6 * vA);
  }
`;

const easeK = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

/*
 * Rótulos: o quadro roda a 60 Hz, mas a maioria dos rótulos não muda de um quadro
 * para o outro. Só escreve no style quando o valor (já arredondado) muda: cada
 * escrita invalida estilo e composição do rótulo.
 */
type Cached = HTMLElement & { __o?: string; __t?: string };
const putO = (el: HTMLElement, v: string) => {
  const c = el as Cached;
  if (c.__o === v) return;
  c.__o = v;
  el.style.opacity = v;
};
const putT = (el: HTMLElement, v: string) => {
  const c = el as Cached;
  if (c.__t === v) return;
  c.__t = v;
  el.style.transform = v;
};

export function createGraph(opts: GraphEngineOptions): GraphEngine {
  const { canvas, container, data, reduced, mobile } = opts;
  const N = data.nodes.length;

  // Sem MSAA no canvas: no desktop tudo passa pelo compositor do bloom (render
  // targets próprios, sem multisample), então o antialias do canvas só custava
  // GPU; no celular já era desligado.
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: mobile ? "low-power" : "high-performance",
  });
  // DPR até 1,5: o grafo é feito de pontos com brilho e o bloom já borra; em
  // telas 2x a diferença não se vê, e o custo de GPU cai quase pela metade.
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x05060b, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 200);
  const baseDist = mobile ? 23 : 22;
  camera.position.set(0, 0, baseDist);

  const rig = new THREE.Group(); // deslocamento lateral + parallax
  const graph = new THREE.Group(); // rotação (auto, arrasto, foco)
  rig.add(graph);
  scene.add(rig);

  const shared = {
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uScale: { value: mobile ? 175 : 175 },
    uDim: { value: 0 },
    uIntro: { value: reduced ? 1 : 0 },
    uFogNear: { value: baseDist - 8 },
    uFogFar: { value: baseDist + 12 },
    uPulse: { value: reduced ? 0 : 1 },
    uLitK: { value: 1 },
    uLitA: { value: 1 },
    // Sem bloom no celular: arestas mais fortes para compensar.
    uBoost: { value: mobile ? 1.25 : 1 },
  };

  /* ---------------------------------------------------------------- nós */
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const size = new Float32Array(N);
  const seed = new Float32Array(N);
  const lit = new Float32Array(N);
  const litTarget = new Float32Array(N);
  const hover = new Float32Array(N);
  const rgbOf = (kind: string) => hexToRgb(opts.colors[kind] ?? "#ffffff");
  data.nodes.forEach((n, i) => {
    pos.set([n.x, n.y, n.z], i * 3);
    col.set(rgbOf(n.kind), i * 3);
    size[i] = n.size;
    seed[i] = ((i * 2654435761) >>> 0) / 4294967296;
  });
  const nodeGeo = new THREE.BufferGeometry();
  nodeGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  nodeGeo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  nodeGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  nodeGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const litAttr = new THREE.BufferAttribute(lit, 1).setUsage(THREE.DynamicDrawUsage);
  const hoverAttr = new THREE.BufferAttribute(hover, 1).setUsage(THREE.DynamicDrawUsage);
  nodeGeo.setAttribute("aLit", litAttr);
  nodeGeo.setAttribute("aHover", hoverAttr);
  const nodeMat = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: NODE_VERT,
    fragmentShader: NODE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(nodeGeo, nodeMat);
  points.frustumCulled = false;
  graph.add(points);

  /* ------------------------------------------------------------ arestas */
  const E = data.edges.length;
  const ePos = new Float32Array(E * 6);
  const eCol = new Float32Array(E * 6);
  const eLit = new Float32Array(E * 2);
  const eSeed = new Float32Array(E * 2);
  const eSame = new Float32Array(E * 2);
  data.edges.forEach(([a, b], i) => {
    eSame[i * 2] = eSame[i * 2 + 1] = data.same[i];
    ePos.set(pos.subarray(a * 3, a * 3 + 3), i * 6);
    ePos.set(pos.subarray(b * 3, b * 3 + 3), i * 6 + 3);
    eCol.set(col.subarray(a * 3, a * 3 + 3), i * 6);
    eCol.set(col.subarray(b * 3, b * 3 + 3), i * 6 + 3);
    eSeed[i * 2] = seed[a];
    eSeed[i * 2 + 1] = seed[b];
  });
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute("position", new THREE.BufferAttribute(ePos, 3));
  edgeGeo.setAttribute("aColor", new THREE.BufferAttribute(eCol, 3));
  edgeGeo.setAttribute("aSeed", new THREE.BufferAttribute(eSeed, 1));
  edgeGeo.setAttribute("aSame", new THREE.BufferAttribute(eSame, 1));
  const eLitAttr = new THREE.BufferAttribute(eLit, 1).setUsage(THREE.DynamicDrawUsage);
  edgeGeo.setAttribute("aLit", eLitAttr);
  const edgeMat = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: EDGE_VERT,
    fragmentShader: EDGE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lines = new THREE.LineSegments(edgeGeo, edgeMat);
  lines.frustumCulled = false;
  graph.add(lines);

  /* ------------------------------------------- partículas nas arestas */
  let flow: THREE.Points | null = null;
  let fLit: Float32Array | null = null;
  let fLitAttr: THREE.BufferAttribute | null = null;
  let flowEdge: Uint32Array | null = null;
  const sameEdges = data.edges.map((_, i) => i).filter((i) => data.same[i]);
  if (!reduced && sameEdges.length > 0) {
    const SE = sameEdges.length;
    const F = Math.min(mobile ? 180 : 700, Math.round(SE * (mobile ? 0.5 : 0.8)));
    const fStart = new Float32Array(F * 3);
    const fEnd = new Float32Array(F * 3);
    const fCol = new Float32Array(F * 3);
    const fPhase = new Float32Array(F);
    const fSpeed = new Float32Array(F);
    fLit = new Float32Array(F);
    flowEdge = new Uint32Array(F);
    for (let i = 0; i < F; i++) {
      const e = sameEdges[(i * 7919) % SE];
      flowEdge[i] = e;
      const [a, b] = data.edges[e];
      const fwd = i % 2 === 0;
      fStart.set(pos.subarray((fwd ? a : b) * 3, (fwd ? a : b) * 3 + 3), i * 3);
      fEnd.set(pos.subarray((fwd ? b : a) * 3, (fwd ? b : a) * 3 + 3), i * 3);
      fCol.set(col.subarray(a * 3, a * 3 + 3), i * 3);
      fPhase[i] = ((i * 40503) % 1000) / 1000;
      fSpeed[i] = 0.12 + (((i * 9973) % 100) / 100) * 0.28;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(fStart, 3));
    g.setAttribute("aStart", new THREE.BufferAttribute(fStart, 3));
    g.setAttribute("aEnd", new THREE.BufferAttribute(fEnd, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(fCol, 3));
    g.setAttribute("aPhase", new THREE.BufferAttribute(fPhase, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(fSpeed, 1));
    fLitAttr = new THREE.BufferAttribute(fLit, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aLit", fLitAttr);
    flow = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: shared,
        vertexShader: FLOW_VERT,
        fragmentShader: FLOW_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    flow.frustumCulled = false;
    graph.add(flow);
  }

  /* --------------------------------------------------- poeira de fundo */
  const D = mobile ? 380 : 1100;
  const dPos = new Float32Array(D * 3);
  const dCol = new Float32Array(D * 3);
  const dSeed = new Float32Array(D);
  const dustPalette = ["#7C5CFF", "#2CE5FF", "#A3A9C7", "#FF3D9A"].map(hexToRgb);
  for (let i = 0; i < D; i++) {
    const s1 = ((i * 2654435761) >>> 0) / 4294967296;
    const s2 = ((i * 2246822519) >>> 0) / 4294967296;
    const s3 = ((i * 3266489917) >>> 0) / 4294967296;
    const r = 26 + s3 * 50;
    const th = s1 * Math.PI * 2;
    const ph = Math.acos(2 * s2 - 1);
    dPos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.7, r * Math.sin(ph) * Math.sin(th) - 10], i * 3);
    const c = dustPalette[i % 7 === 0 ? 3 : i % 3];
    dCol.set(c.map((v) => v * 0.7), i * 3);
    dSeed[i] = s3;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
  dustGeo.setAttribute("aColor", new THREE.BufferAttribute(dCol, 3));
  dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(dSeed, 1));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.ShaderMaterial({
      uniforms: shared,
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);

  /* ------------------------- trilha entre os nós acesos, na ordem do ranking */
  const PATH_MAX = 12;
  /** Pares (a, b) de cada trecho da trilha e a máscara dos trechos desenhados em repouso. */
  const pathPairs: number[] = [];
  let pathMask = -1;
  const pathPos = new Float32Array(PATH_MAX * 2 * 3);
  const pathGeo = new THREE.BufferGeometry();
  const pathPosAttr = new THREE.BufferAttribute(pathPos, 3).setUsage(THREE.DynamicDrawUsage);
  pathGeo.setAttribute("position", pathPosAttr);
  pathGeo.setDrawRange(0, 0);
  const uPath = { value: 0 };
  const pathLines = new THREE.LineSegments(
    pathGeo,
    new THREE.ShaderMaterial({
      uniforms: { uPath },
      vertexShader: PATH_VERT,
      fragmentShader: PATH_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  pathLines.frustumCulled = false;
  graph.add(pathLines);

  const PER_SEG = 5;
  let pathFlow: THREE.Points | null = null;
  let pfStart: THREE.BufferAttribute | null = null;
  let pfEnd: THREE.BufferAttribute | null = null;
  if (!reduced) {
    const P = PATH_MAX * PER_SEG;
    const g = new THREE.BufferGeometry();
    pfStart = new THREE.BufferAttribute(new Float32Array(P * 3), 3).setUsage(THREE.DynamicDrawUsage);
    pfEnd = new THREE.BufferAttribute(new Float32Array(P * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const pCol = new Float32Array(P * 3);
    const pPhase = new Float32Array(P);
    const pSpeed = new Float32Array(P);
    const pLit = new Float32Array(P).fill(1);
    for (let i = 0; i < P; i++) {
      pCol.set([0.776, 1, 0.239], i * 3);
      pPhase[i] = (i % PER_SEG) / PER_SEG;
      pSpeed[i] = 0.22;
    }
    g.setAttribute("position", pfStart);
    g.setAttribute("aStart", pfStart);
    g.setAttribute("aEnd", pfEnd);
    g.setAttribute("aColor", new THREE.BufferAttribute(pCol, 3));
    g.setAttribute("aPhase", new THREE.BufferAttribute(pPhase, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(pSpeed, 1));
    g.setAttribute("aLit", new THREE.BufferAttribute(pLit, 1));
    g.setDrawRange(0, 0);
    pathFlow = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: shared,
        vertexShader: FLOW_VERT,
        fragmentShader: FLOW_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    pathFlow.frustumCulled = false;
    graph.add(pathFlow);
  }

  /* --------------------------------------------------------------- rótulos */
  const layer = opts.labels;
  layer.replaceChildren();
  const hubIdx = data.nodes.flatMap((n, i) => (n.hub ? [i] : []));
  const hubEls = hubIdx.map((i) => {
    const el = document.createElement("span");
    el.className = "hub";
    el.style.setProperty("--kind", opts.colors[data.nodes[i].kind] ?? "#fff");
    el.textContent = data.nodes[i].key;
    layer.append(el);
    return el;
  });
  const LIT_MAX = 10;
  const litEls = Array.from({ length: LIT_MAX }, () => {
    const el = document.createElement("span");
    el.className = "lit";
    putO(el, "0");
    layer.append(el);
    return el;
  });
  let litOrder: number[] = [];
  let litRanked = false;
  /** Texto inteiro e compacto ("#2 · 275") de cada rótulo aceso; 0 = inteiro na tela, 1 = compacto. */
  const litFull: string[] = Array(LIT_MAX).fill("");
  const litShort: string[] = Array(LIT_MAX).fill("");
  /** Forma intermediária: rank, nome abreviado (até 10 caracteres + …) e pontuação. */
  const litMid: string[] = Array(LIT_MAX).fill("");
  const litMode = new Int8Array(LIT_MAX);
  /** Posição no ranking de cada etiqueta (◆ e sem ranking = 0), lida uma vez por consulta. */
  const litRank = new Int16Array(LIT_MAX);
  /** Caixas dos rótulos acesos já postos neste quadro (colisão entre eles). */
  const litBox: number[] = [];
  /** Rótulos de nível de detalhe: com zoom, os nós perto do ponteiro ganham nome. */
  const ZL_MAX = 9;
  const zlEls = Array.from({ length: ZL_MAX }, () => {
    const el = document.createElement("span");
    el.className = "zl";
    putO(el, "0");
    layer.append(el);
    return el;
  });
  const zlNode = new Int32Array(ZL_MAX).fill(-1);
  const degree = new Float32Array(N);
  data.edges.forEach(([a, b]) => {
    degree[a]++;
    degree[b]++;
  });
  const isHub = new Uint8Array(N);
  hubIdx.forEach((i) => (isHub[i] = 1));
  /**
   * Retângulos da página que os rótulos não podem cobrir (CTAs do hero,
   * header), em coordenadas do canvas. Recalculados na rolagem e no resize,
   * nunca no quadro (sem leitura de layout por frame).
   */
  const avoid: number[] = [];
  /**
   * Blocos de texto do hero (título, tagline, parágrafo): sem rótulos por
   * cima fora do modo explorar. No desktop a coluna já é bloqueada inteira;
   * abaixo de 1024 px o grafo ocupa a largura toda e precisa destes recortes.
   */
  const avoidText: number[] = [];
  const measureAvoid = () => {
    avoid.length = 0;
    avoidText.length = 0;
    const c = canvas.getBoundingClientRect();
    const els = [...document.querySelectorAll<HTMLElement>("[data-graph-avoid]")];
    const head = document.querySelector<HTMLElement>("header [data-graph-avoid-bar], header");
    if (head) els.push(head);
    const push = (list: number[], el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      list.push(r.left - c.left - 8, r.top - c.top - 8, r.right - c.left + 8, r.bottom - c.top + 8);
    };
    for (const el of els) push(avoid, el);
    if (!textCol) for (const el of document.querySelectorAll<HTMLElement>("[data-graph-avoid-text]")) push(avoidText, el);
  };
  let avoidRaf = 0;
  const onAvoid = () => {
    if (!avoidRaf)
      avoidRaf = requestAnimationFrame(() => {
        avoidRaf = 0;
        measureAvoid();
      });
  };
  // Só mede com o grafo rodando (na tela): fora dela a rolagem não lê layout.
  const onScrollAvoid = () => {
    if (running) onAvoid();
  };
  window.addEventListener("scroll", onScrollAvoid, { passive: true });
  window.addEventListener("resize", onAvoid);
  onAvoid();
  const hitsAvoid = (x1: number, y1: number, x2: number, y2: number) => {
    for (let b = 0; b < avoid.length; b += 4) {
      if (x1 < avoid[b + 2] && x2 > avoid[b] && y1 < avoid[b + 3] && y2 > avoid[b + 1]) return true;
    }
    // Explorar, ou foco ao lado da gaveta (o texto do hero esmaece): o texto não barra rótulos.
    if (explore || insets.right > 0) return false;
    for (let b = 0; b < avoidText.length; b += 4) {
      if (x1 < avoidText[b + 2] && x2 > avoidText[b] && y1 < avoidText[b + 3] && y2 > avoidText[b + 1]) return true;
    }
    return false;
  };
  /** Chave curta para rótulo: corta na palavra inteira, até ~22 caracteres. */
  const shortKey = (key: string) => {
    if (key.length <= 26) return key;
    const cut = key.slice(0, 26);
    const sp = cut.lastIndexOf(" ");
    return `${(sp > 10 ? cut.slice(0, sp) : cut).replace(/[\s,.;:—–-]+$/, "")}…`;
  };
  /**
   * Corte no meio, nunca no fim: em caminho, mantém o primeiro e o último segmento
   * ("/empresa/…/[tipo]"); em texto, começo e fim. O rótulo aceso guarda rank e pontuação.
   */
  const midCut = (key: string, max = 30) => {
    if (key.length <= max) return key;
    const parts = key.split("/");
    if (parts.length > 3) {
      const lead = key.startsWith("/") ? `/${parts[1]}` : parts[0];
      const tail = parts.at(-1) ?? "";
      const short = `${lead}/…/${tail}`;
      if (short.length <= max + 4) return short;
    }
    const h = Math.ceil((max - 1) * 0.6);
    return `${key.slice(0, h)}…${key.slice(key.length - (max - 1 - h))}`;
  };
  /**
   * Fato (linha de um mapa): o rótulo é o título curto do fato, sem o arquivo de origem
   * nem o tipo ("Demonstrações contábeis…", "src/lib/navegacao.ts"), o mesmo título que o
   * terminal mostra na linha da chave. Frase: corte no fim, na palavra; caminho: no meio.
   */
  const factLabel = (node: GraphNode, max = 26) => {
    const { title } = factParts(node.key);
    if (!title.includes(" ")) return midCut(title, max + 4);
    if (title.length <= max) return title;
    const cut = title.slice(0, max);
    const sp = cut.lastIndexOf(" ");
    return `${(sp > 10 ? cut.slice(0, sp) : cut).replace(/[\s,.;:—–(-]+$/, "")}…`;
  };
  /** "#1 <chave> · 275": só a chave encolhe; o rank e a pontuação ficam inteiros. */
  const litLabel = (label: string, node?: GraphNode) => {
    const m = /^((?:#\d+|◆) )(.*)( · [\d.,]+)$/.exec(label);
    if (!m) return midCut(label, 44);
    if (node?.kind === "fact") return `${m[1]}${factLabel(node)}${m[3]}`;
    // Frase (fato, documento): corta no fim, na palavra; caminho ou chave: corte no meio.
    const key = m[2].split(" | ")[0];
    // Com espaço é frase (mesmo citando um caminho): corta no fim, sempre em palavra inteira.
    const sentence = key.includes(" ");
    return `${m[1]}${sentence ? shortKey(key) : midCut(key)}${m[3]}`;
  };
  /** Nome abreviado para a forma intermediária: último segmento do caminho, até 10 caracteres + …. */
  const abbr = (node: GraphNode) => {
    const base = node.kind === "fact" ? factLabel(node) : node.key.split(" | ")[0];
    const tail = base.includes(" ") ? base : base.split("/").filter(Boolean).pop() || base;
    return tail.length <= 11 ? tail : `${tail.slice(0, 10)}…`;
  };
  const labelW = (i: number) => Math.min(220, shortKey(data.nodes[i].key).length * 6.8 + 24);
  const hubShown: number[] = [];
  const hubFog = new Float32Array(hubIdx.length);
  /** Borda direita útil para rótulos: com a gaveta do terminal aberta, a borda dela. */
  const edge = () => width * (1 - insets.right);
  /** Rótulo encobrindo a barra de controles ou o texto do hero: some. */
  const labelBlocked = (x: number, y: number, text = true) => {
    // Fechado (sem foco): nada na faixa da barra de controles, da legenda e do chip "nós acesos".
    if (y > height - (focusing ? 64 : 136) || y < 8 || x > edge() - 40) return true;
    // Gaveta aberta: rótulos só dentro da área livre (abaixo do header, acima da barra).
    if (focusing && !explore && insets.bottom + insets.top > 0) {
      if (y > height * (1 - insets.bottom) - 6 || y < height * insets.top + 18) return true;
    }
    if (!text || explore) return false;
    // Foco ao lado da gaveta: o texto do hero recua e a metade esquerda é do grafo.
    if (insets.right > 0) return false;
    // Telas largas: a coluna de texto do hero (até ~62% da largura) fica sem rótulos. A regra
    // vale pelo canto esquerdo da caixa: nenhum rótulo entra ali, nem cortado.
    return textCol && x < width * 0.62;
  };

  /* --------------------------------------------------------------- bloom */
  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  if (!mobile) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.95, 0.55, 0.12);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  /* ------------------------------------------------------------- estado */
  const BLACK = new THREE.Color(0x000000);
  const clearTmp = new THREE.Color();
  let clearMix = 0;
  const q = new THREE.Quaternion();
  /**
   * Foco: o ponto (coordenadas do grafo) que vai para o eixo da câmera. O
   * grafo gira em volta dele; com a gaveta aberta, o eixo da câmera desloca
   * (view offset) para o centro da área livre, sem mexer no DOM: o hit-test
   * continua usando a mesma projeção do desenho.
   */
  let focusing = false;
  /** Destaque em repouso: o terminal fechou com nós acesos (enquadramento padrão, trilha fraca). */
  let quiet = false;
  const focusPt = new THREE.Vector3();
  let focusDist = baseDist;
  /** Nó escolhido pelo clique (-1: nenhum) e o destaque vindo do barramento. */
  let sel = -1;
  let adj: number[][] | null = null;
  const litBase = new Float32Array(N);
  const pivot = [new Damp(), new Damp(), new Damp()];
  const dist = new Damp(baseDist);
  const rigXD = new Damp();
  const rigYD = new Damp();
  const offX = new Damp();
  const offY = new Damp();
  let viewOff = { x: 0, y: 0, w: 0, h: 0 };
  let rigXTarget = 0;
  let rigYTarget = 0;
  const pivotW = new THREE.Vector3();
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  const drag = { active: false, id: -1, x: 0, y: 0, sx: 0, sy: 0, vx: 0, vy: 0, moved: false };
  const pointer = { x: 0, y: 0, inside: false };
  let hovered = -1;
  /** A câmera ainda desliza rumo ao foco (o tooltip espera ela parar). */
  let camMoving = false;
  const insets = { right: 0, bottom: 0, top: 0 };
  // Zoom do usuário: nível (1 = padrão), ponto de ancoragem em NDC e deslocamento da câmera.
  let explore = false;
  let level = 1;
  let levelTarget = 1;
  let reportedLevel = 1;
  const anchor = { x: 0, y: 0 };
  const pan = { x: 0, y: 0 };
  let panHome = false;
  let baseZ = baseDist;
  const panDrag = { active: false, id: -1, x: 0, y: 0 };
  let dirty = true;
  let running = true;
  let raf = 0;
  let last = performance.now();
  let start = last;
  let disposed = false;
  /** Movimento automático ligado (o botão de pausa do hero desliga). */
  let motion = true;
  /** Relógio das animações perpétuas: só anda com o movimento ligado. */
  let tAnim = 0;
  let width = 1;
  let height = 1;
  /**
   * Layout de duas colunas do hero (viewport ≥ 1024 px, o mesmo breakpoint do CSS). Pelo
   * viewport, não pela largura do canvas: com barra de rolagem o canvas tem ~1014 px a 1024.
   */
  let textCol = false;

  let firstResize = true;
  function resize() {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    textCol = window.matchMedia("(min-width: 1024px)").matches;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Em telas largas o grafo ocupa a metade direita; no celular fica atrás do texto.
    rigXTarget = !explore && camera.aspect > 1.15 ? Math.min(10, camera.aspect * 4.1) : 0;
    // Em retrato o grafo sobe para trás do nome.
    rigYTarget = !explore && camera.aspect < 0.8 ? 6.5 : 0;
    if (firstResize) {
      rigXD.set(rigXTarget);
      rigYD.set(rigYTarget);
    }
    viewOff = { x: 0, y: 0, w: 0, h: 0 };
    camera.updateProjectionMatrix();
    composer?.setSize(width, height);
    composer?.setPixelRatio(dpr);
    if (bloom) bloom.resolution.set(width / 2, height / 2);
    firstResize = false;
    dirty = true;
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  /* ---------------------------------------------------------- destaque */
  const tmp = new THREE.Vector3();

  /** Destaque final = o do barramento + o nó escolhido (forte) e os vizinhos (fraco). */
  function composeLit() {
    litTarget.set(litBase);
    if (sel >= 0) {
      adj ??= neighborsOf(data.edges, N);
      for (const j of adj[sel]) litTarget[j] = Math.max(litTarget[j], 0.35);
      litTarget[sel] = 1;
    }
    if (reduced) lit.set(litTarget);
    dirty = true;
  }

  /** Leva o ponto de foco para o centro da área livre, a esta distância. */
  function focusOn(point: THREE.Vector3, d: number) {
    focusPt.copy(point);
    focusDist = d;
    focusing = true;
    // Foco novo: volta ao zoom padrão e para a inércia do arrasto.
    levelTarget = 1;
    panHome = true;
    drag.vx = drag.vy = 0;
    report();
    dirty = true;
  }

  function setLit(ids: string[], weights?: number[], labels?: string[], keepView = false) {
    litBase.fill(0);
    let count = 0;
    const ordered: number[] = [];
    const orderedLabels: string[] = [];
    const centroid = new THREE.Vector3();
    let wsum = 0;
    ids.forEach((id, k) => {
      const i = data.index.get(id);
      if (i === undefined) return;
      const w = Math.max(0.5, Math.min(1, weights?.[k] ?? 1));
      if (litBase[i] === 0) {
        count++;
        ordered.push(i);
        orderedLabels.push(labels?.[k] ?? "");
      }
      litBase[i] = w;
      centroid.x += pos[i * 3] * w;
      centroid.y += pos[i * 3 + 1] * w;
      centroid.z += pos[i * 3 + 2] * w;
      wsum += w;
    });
    composeLit();
    opts.onLitChange(count);

    // Rótulos (rank · score) e a trilha só fazem sentido para um ranking curto.
    const ranked = !!labels && labels.length > 0 && ordered.length <= LIT_MAX;
    // Busca ampla (sem ranking): os primeiros resultados ganham o nome, sem a trilha.
    litOrder = ranked ? ordered : ordered.slice(0, LIT_MAX);
    litEls.forEach((el, k) => {
      const i = litOrder[k];
      const full = ranked
        ? litLabel(orderedLabels[k] ?? "", i !== undefined ? data.nodes[i] : undefined)
        : i !== undefined
          ? data.nodes[i].kind === "fact"
            ? factLabel(data.nodes[i])
            : midCut(data.nodes[i].key)
          : "";
      const m = /^(#\d+|◆) (.*) (· [\d.,]+)$/.exec(orderedLabels[k] ?? "");
      litFull[k] = full;
      litShort[k] = ranked && m ? `${m[1]} ${m[3]}` : i !== undefined ? shortKey(data.nodes[i].key) : "";
      litMid[k] = ranked && m && i !== undefined ? `${m[1]} ${abbr(data.nodes[i])} ${m[3]}` : ranked ? "" : litShort[k];
      litMode[k] = 0;
      litRank[k] = Number(/^#(\d+)/.exec(full)?.[1] ?? 0);
      el.textContent = full;
      putO(el, "0");
    });
    // Resultado com o mesmo título do clicado (r4: "◆ Demonstrações contábeis…" e "#3
    // Demonstrações contábeis", nós diferentes): o #n passa a mostrar o caminho dele.
    if (ranked) {
      const nameOf = (s: string) =>
        (/^(?:#\d+|◆) (.*) · [\d.,]+$/.exec(s)?.[1] ?? "").replace(/…/g, "").trim().toLocaleLowerCase("pt-BR");
      const kd = litFull.findIndex((s, k) => k < litOrder.length && s.startsWith("◆ "));
      const dn = kd >= 0 ? nameOf(litFull[kd]) : "";
      litOrder.forEach((i, k) => {
        if (k === kd || dn.length < 6) return;
        const n = nameOf(litFull[k]);
        const len = Math.min(14, dn.length, n.length);
        if (len < 6 || n.slice(0, len) !== dn.slice(0, len)) return;
        const m = /^(#\d+) .* (· [\d.,]+)$/.exec(litFull[k]);
        const node = data.nodes[i];
        // Caminho do próprio nó (no fato, o 1º trecho do complemento), pelos dois últimos
        // segmentos: "…/demonstracoes/[ano]".
        const raw = node.kind === "fact" ? factParts(node.key).sub.split(" · ")[0] : node.key.split(" | ")[0];
        const segs = raw.replace(/\/+$/, "").split("/").filter(Boolean);
        if (!m || !segs.length) return;
        const alt = segs.length > 2 ? midCut(`…/${segs.slice(-2).join("/")}`, 28) : midCut(raw, 28);
        const tail = segs[segs.length - 1];
        litFull[k] = `${m[1]} ${alt} ${m[2]}`;
        litMid[k] = `${m[1]} ${tail.length <= 11 ? tail : `${tail.slice(0, 10)}…`} ${m[2]}`;
        litEls[k].textContent = litFull[k];
      });
    }
    litRanked = ranked;
    shared.uLitK.value = count > LIT_MAX ? 0.5 : 1;
    const segs = ranked ? Math.min(PATH_MAX, ordered.length - 1) : 0;

    pathPairs.length = 0;
    pathMask = -1;
    for (let k = 0; k < segs; k++) {
      const a = ordered[k];
      const b = ordered[k + 1];
      pathPairs.push(a, b);
      pathPos.set(pos.subarray(a * 3, a * 3 + 3), k * 6);
      pathPos.set(pos.subarray(b * 3, b * 3 + 3), k * 6 + 3);
      if (pfStart && pfEnd) {
        for (let j = 0; j < PER_SEG; j++) {
          (pfStart.array as Float32Array).set(pos.subarray(a * 3, a * 3 + 3), (k * PER_SEG + j) * 3);
          (pfEnd.array as Float32Array).set(pos.subarray(b * 3, b * 3 + 3), (k * PER_SEG + j) * 3);
        }
      }
    }
    pathPosAttr.needsUpdate = true;
    pathGeo.setDrawRange(0, Math.max(0, segs) * 2);
    if (pathFlow && pfStart && pfEnd) {
      pfStart.needsUpdate = true;
      pfEnd.needsUpdate = true;
      pathFlow.geometry.setDrawRange(0, Math.max(0, segs) * PER_SEG);
    }

    // Com um nó escolhido, a vista enquadra o nó e os primeiros resultados acesos (todos à
    // vista na área livre ao lado da gaveta), com o clicado puxando o centro para si.
    selRanked = ordered.slice(0, LIT_MAX);
    if (sel >= 0) {
      if (!keepView) frameSelection();
      return;
    }
    if (count === 0 || keepView) {
      if (!keepView) focusing = false;
      dirty = true;
      return;
    }
    // Gaveta aberta (consulta digitada): enquadra o ranking na área livre ao lado dela, como
    // no clique, para nenhum aceso cair no canto sob a legenda ou atrás da gaveta.
    if (ranked && insets.right + insets.bottom + insets.top > 0 && !explore) {
      frameSelection(ordered[0], ordered);
      return;
    }
    centroid.divideScalar(wsum);
    // Distância pelo espalhamento dos acesos em volta do centróide.
    let spread = 0;
    for (const i of ordered) {
      const dx = pos[i * 3] - centroid.x;
      const dy = pos[i * 3 + 1] - centroid.y;
      const dz = pos[i * 3 + 2] - centroid.z;
      spread += (dx * dx + dy * dy + dz * dz) * litBase[i];
    }
    spread = Math.sqrt(spread / wsum);
    focusOn(centroid, Math.min(baseDist, Math.max(mobile ? 15 : 13, spread * 1.8 + 8)));
  }

  /** Resultados acesos (na ordem do ranking) que a vista do nó escolhido tenta enquadrar. */
  let selRanked: number[] = [];
  const frameC = new THREE.Vector3();
  /**
   * Enquadra o nó escolhido no centro da área livre, com os primeiros acesos em volta. O
   * centro parte do clicado e só desliza rumo ao grupo aceso enquanto o clicado ficar perto
   * do centro da área livre (menos de 12% dele, nos dois eixos); os acesos decidem a distância, pela esfera
   * em volta do centro que cabe na área livre com 48 px de folga (64 px dos lados, para as
   * etiquetas). Se não couber, recua até 2,4× o padrão com os 3 primeiros.
   */
  const frameG = new THREE.Vector3();
  const frameQ = new THREE.Quaternion();
  function frameSelection(primary = sel, ranked = selRanked) {
    if (primary < 0) return;
    const sel = primary;
    const fallback = mobile ? 15 : 13;
    const others = ranked.filter((i) => i !== sel);
    // Área livre em px (a gaveta tira a direita no desktop, a base no celular) e a fração
    // útil dela depois da folga.
    const freeW = Math.max(120, width * (1 - insets.right));
    const freeH = Math.max(120, height * (1 - insets.bottom - insets.top));
    const padX = Math.min(insets.right > 0 ? 64 : 24, freeW * 0.2);
    const padY = Math.min(48, freeH * 0.2);
    const fw = (freeW / width) * camera.aspect * ((freeW / 2 - padX) / (freeW / 2));
    const fh = (freeH / height) * ((freeH / 2 - padY) / (freeH / 2));
    // Faixa livre estreita ao lado da gaveta (< 600 px, ex. 1024): as etiquetas acesas
    // precisam de mais folga; o enquadramento recua um pouco.
    const fit = tanHalf * Math.min(fw, fh) * (insets.right > 0 && freeW < 600 ? 0.85 : 0.95);
    // Meia-altura e meia-largura da área livre em unidades do mundo, por unidade de distância.
    const halfH = tanHalf * (freeH / height);
    const halfW = tanHalf * camera.aspect * (freeW / width);
    const sx0 = pos[sel * 3];
    const sy0 = pos[sel * 3 + 1];
    const sz0 = pos[sel * 3 + 2];
    const maxD = baseDist * 2.4;
    // Faixa estreita ao lado da gaveta (< 600 px, ex. 1024): a esfera em volta do clicado
    // sobrava num eixo e cortava no outro (r4: #4/#5 fora à esquerda, acesos colados à base).
    // Aqui o centro é o próprio ◆ (decisão: o nó clicado no centro da área livre), na
    // orientação atual (o giro para enquanto a gaveta enquadra), e a distância é a menor em
    // que o ◆ e os cinco primeiros cabem em volta dele, de forma simétrica. r5: centrar a
    // caixa do grupo deixava o ◆ colado ao header no 2º clique. Se nem a 2,4× couberem, o
    // centro escorrega no máximo ~10% da área livre rumo ao grupo; o resto vira pílula.
    if (insets.right > 0 && freeW < 600 && others.length) {
      const set = [sel, ...others.slice(0, 5)];
      frameQ.copy(q);
      tmp.set(sx0, sy0, sz0).applyQuaternion(frameQ);
      const ax = tmp.x;
      const ay = tmp.y;
      const az = tmp.z;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const i of set) {
        tmp.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyQuaternion(frameQ);
        x0 = Math.min(x0, tmp.x);
        x1 = Math.max(x1, tmp.x);
        y0 = Math.min(y0, tmp.y);
        y1 = Math.max(y1, tmp.y);
      }
      const bx = (x0 + x1) / 2;
      const by = (y0 + y1) / 2;
      // Meia-largura útil: as etiquetas saem para o lado do nó (até ~150 px); a vertical
      // guarda 56 px do header e da barra.
      const hw = halfW * Math.max(0.3, (freeW / 2 - Math.min(150, freeW * 0.3)) / (freeW / 2));
      const hh = halfH * Math.max(0.3, (freeH / 2 - Math.min(56, freeH * 0.2)) / (freeH / 2));
      const need = (cx: number, cy: number) => {
        let d = fallback;
        for (const i of set) {
          tmp.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyQuaternion(frameQ);
          const dz = tmp.z - az;
          d = Math.max(d, Math.abs(tmp.x - cx) / hw + dz, Math.abs(tmp.y - cy) / hh + dz);
        }
        return d;
      };
      let cx = ax;
      let cy = ay;
      let d = need(ax, ay);
      if (d > maxD) {
        for (let st = 1; st <= 10; st++) {
          const sf = st / 10;
          const tx = ax + (bx - ax) * sf;
          const ty = ay + (by - ay) * sf;
          const td = need(tx, ty);
          const dd = Math.min(td, maxD);
          // Desvio do ◆ até ~10% da área livre em cada eixo (meia-área = halfW·d).
          if (Math.abs(tx - ax) > 0.2 * halfW * dd || Math.abs(ty - ay) > 0.2 * halfH * dd) break;
          if (td < d) {
            d = td;
            cx = tx;
            cy = ty;
          }
          if (td <= maxD) break;
        }
      }
      frameC.set(cx, cy, az).applyQuaternion(frameQ.invert());
      focusOn(frameC, Math.min(d, maxD));
      return;
    }
    // Os cinco que o terminal lista cabem sempre (até 2,4× o padrão): a lista de 5 linhas vira
    // 5 etiquetas no grafo. Antes, além de 1,3× o padrão o enquadramento caía para os 3
    // primeiros e o #4/#5 ficavam fora da tela à esquerda ou sem rótulo. O que ainda não
    // couber vira pílula na borda (edgePill).
    const tries: [number, number][] = [[Math.min(5, others.length), Infinity]];
    for (const [k, limit] of tries) {
      if (k <= 0) break;
      const set = others.slice(0, k);
      frameG.set(0, 0, 0);
      for (const i of set) frameG.add(tmp.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
      frameG.divideScalar(set.length);
      // Desliza o centro do clicado (s = 0) rumo ao grupo (s = 1): fica a menor distância
      // em que todos cabem com o clicado ainda perto do centro.
      let best = Infinity;
      let bestS = 0;
      for (let st = 0; st <= 10; st++) {
        const sf = st / 10;
        const cx = sx0 + (frameG.x - sx0) * sf;
        const cy = sy0 + (frameG.y - sy0) * sf;
        const cz = sz0 + (frameG.z - sz0) * sf;
        let r = Math.hypot(sx0 - cx, sy0 - cy, sz0 - cz);
        for (const i of set) r = Math.max(r, Math.hypot(pos[i * 3] - cx, pos[i * 3 + 1] - cy, pos[i * 3 + 2] - cz));
        const d = Math.max(fallback, r / fit + r);
        // Desvio do clicado (ele orbita o centro): até 11% da área livre em cada eixo (folga para a
        // profundidade e a órbita lenta: na tela fica a menos de ~15%).
        const off = Math.hypot(sx0 - cx, sy0 - cy, sz0 - cz);
        // Com a gaveta (a vista aproxima ~15% no fim, ver `tight`): o desvio cabe em ~6%.
        if (off > (insets.right > 0 ? 0.12 : 0.22) * Math.min(d, maxD) * Math.min(halfH, halfW)) break;
        if (d < best) {
          best = d;
          bestS = sf;
        }
      }
      if (best <= limit || limit === Infinity) {
        frameC.set(sx0 + (frameG.x - sx0) * bestS, sy0 + (frameG.y - sy0) * bestS, sz0 + (frameG.z - sz0) * bestS);
        // Gaveta à direita com área larga (1440): a esfera 3D é folgada demais na tela (r5: a
        // nuvem ocupava ~480×450 px da metade esquerda); aproxima ~15% no mesmo tween.
        const tight = insets.right > 0 ? 0.85 : 1;
        focusOn(frameC, Math.max(fallback, Math.min(best, maxD) * tight));
        return;
      }
    }
    frameC.set(sx0, sy0, sz0);
    focusOn(frameC, fallback);
  }

  function select(id: string | null) {
    const i = id === null ? -1 : (data.index.get(id) ?? -1);
    const prev = sel;
    sel = i;
    if (prev >= 0 && prev !== hovered) hover[prev] = 0;
    if (i >= 0) hover[i] = 1;
    // Nó novo: o ranking anterior não vale para ele (a consulta do clique traz o novo).
    if (i !== prev) selRanked = [];
    hoverAttr.needsUpdate = true;
    composeLit();
    if (i < 0) {
      // Solto: volta ao enquadramento padrão (os acesos continuam acesos).
      focusing = false;
      levelTarget = 1;
      panHome = true;
      report();
      return;
    }
    tmp.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    focusOn(tmp, mobile ? 15 : 13);
  }

  /* -------------------------------------------------------------- zoom */
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  function report() {
    if (Math.abs(levelTarget - reportedLevel) > 0.001) {
      reportedLevel = levelTarget;
      opts.onZoom?.(levelTarget);
    }
  }
  function zoomAt(factor: number, x: number, y: number) {
    const next = Math.min(explore ? ZOOM_MAX_EXPLORE : ZOOM_MAX, Math.max(ZOOM_MIN, levelTarget * factor));
    if (next === levelTarget) return;
    levelTarget = next;
    // Com o eixo da câmera deslocado (gaveta aberta), o ponto é medido no quadro inteiro.
    anchor.x = ((x + offX.x) / width) * 2 - 1;
    anchor.y = -(((y + offY.x) / height) * 2 - 1);
    panHome = false;
    // Movimento reduzido: o quadro aplica o nível de uma vez (k = 1), mantendo a âncora.
    report();
    dirty = true;
  }
  /** Mundo por pixel no plano z = 0, na distância atual. */
  const worldPerPx = () => (2 * tanHalf * camera.position.z) / height;
  function panBy(dx: number, dy: number) {
    const w = worldPerPx();
    pan.x -= dx * w;
    pan.y += dy * w;
    panHome = false;
    dirty = true;
  }
  const zoomInput = createZoomInput({
    canvas,
    isExplore: () => explore,
    level: () => levelTarget,
    zoomAt,
    panBy,
    onHint: () => opts.onWheelHint?.(),
    onEngage: (on) => opts.onWheelEngage?.(on),
    // A página rolou com o grafo ampliado: volta ao enquadramento padrão.
    reset: () => {
      if (levelTarget > 1.001) api.resetView();
    },
    blocked: opts.wheelBlocked,
    surface: container.parentElement,
  });
  const onDblClick = (e: MouseEvent) => {
    if (!explore || hovered >= 0) return;
    const r = canvas.getBoundingClientRect();
    zoomAt(1.6, e.clientX - r.left, e.clientY - r.top);
  };
  const onContext = (e: MouseEvent) => {
    if (explore) e.preventDefault();
  };
  canvas.addEventListener("dblclick", onDblClick);
  canvas.addEventListener("contextmenu", onContext);

  /* ---------------------------------------------------------- ponteiro */
  const sx = new Float32Array(N);
  const sy = new Float32Array(N);
  const vis = new Uint8Array(N);
  const dep = new Float32Array(N);
  const mvp = new THREE.Matrix4();

  function project() {
    mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(graph.matrixWorld);
    const e = mvp.elements;
    for (let i = 0; i < N; i++) {
      const x = pos[i * 3];
      const y = pos[i * 3 + 1];
      const z = pos[i * 3 + 2];
      const w = e[3] * x + e[7] * y + e[11] * z + e[15];
      dep[i] = w;
      if (w <= 0.1) {
        vis[i] = 0;
        continue;
      }
      const nx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w;
      const ny = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
      sx[i] = (nx * 0.5 + 0.5) * width;
      sy[i] = (-ny * 0.5 + 0.5) * height;
      vis[i] = nx > -1.05 && nx < 1.05 && ny > -1.05 && ny < 1.05 ? 1 : 0;
    }
  }

  /**
   * Em repouso (terminal fechado, grafo de volta à direita), a trilha fraca só liga acesos
   * que estão os dois na tela e fora da coluna de texto e do header: nenhum fio atravessa o
   * texto do hero nem sobe sob o header rumo a um nó fora do quadro. Com o terminal aberto,
   * todos os trechos.
   */
  function quietPath() {
    let mask = 0;
    const minX = textCol ? width * 0.56 : 0;
    const ok = (i: number) => vis[i] === 1 && sx[i] > minX && sx[i] < width && sy[i] > 90 && sy[i] < height - 70;
    for (let k = 0; k * 2 < pathPairs.length; k++) {
      const a = pathPairs[k * 2];
      const b = pathPairs[k * 2 + 1];
      if (!quiet || (ok(a) && ok(b))) mask |= 1 << k;
    }
    if (mask === pathMask) return;
    pathMask = mask;
    for (let k = 0; k * 2 < pathPairs.length; k++) {
      const a = pathPairs[k * 2];
      const b = mask & (1 << k) ? pathPairs[k * 2 + 1] : a;
      pathPos.set(pos.subarray(a * 3, a * 3 + 3), k * 6);
      pathPos.set(pos.subarray(b * 3, b * 3 + 3), k * 6 + 3);
    }
    pathPosAttr.needsUpdate = true;
  }

  /** Deslocamentos verticais tentados para uma etiqueta acesa: no nó, acima/abaixo, e mais longe. */
  const LIT_DY = [0, -26, 26, -50, 50];
  /** Os cinco primeiros do ranking vão mais longe antes de desistir. */
  const LIT_DY_TOP = [0, -26, 26, -50, 50, -76, 76];
  /** Margem das etiquetas acesas até a borda da tela e da gaveta. */
  const LIT_EDGE = 24;

  /**
   * Pílula compacta na borda da área livre para um resultado sem lugar perto do nó: na
   * altura do nó (limitada à área livre), do lado em que ele está, com seta para ele. Procura
   * uma altura livre de 24 em 24 px; sem nenhuma, desiste (o ponto aceso e o terminal ficam).
   */
  function edgePill(k: number, i: number) {
    const el = litEls[k];
    const ex = edge();
    const left = sx[i] < ex / 2;
    // Com o nome curto ("#5 ferias-13… · 120"): uma seta só com o número não diz para onde aponta.
    const rank = litMid[k] || litShort[k];
    if (!rank) return false;
    const text = left ? `← ${rank}` : `${rank} →`;
    const w = Math.min(352, text.length * 7.1 + 22);
    const x = left ? LIT_EDGE : ex - LIT_EDGE - w;
    const yMin = Math.max(height * insets.top + 28, 28);
    const yMax = (insets.bottom > 0 ? height * (1 - insets.bottom) : height - 64) - 8;
    const y0 = Math.min(yMax, Math.max(yMin, sy[i]));
    for (let t = 0; t < 12; t++) {
      const y = y0 + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * 24;
      if (y < yMin || y > yMax || hitsAvoid(x, y - 10, x + w, y + 10)) continue;
      let clash = false;
      for (let b = 0; b < litBox.length; b += 4)
        if (x < litBox[b + 2] + 10 && x + w + 10 > litBox[b] && y - 20 < litBox[b + 3] && y + 21 > litBox[b + 1]) {
          clash = true;
          break;
        }
      if (clash) continue;
      litBox.push(x, y - 10, x + w, y + 11);
      if (litMode[k] !== 3 || el.textContent !== text) {
        litMode[k] = 3;
        el.textContent = text;
      }
      putO(el, Math.min(1, Math.max(0.6, lit[i] * 1.3)).toFixed(2));
      putT(el, `translate(${Math.round(x)}px, ${Math.round(y - 10)}px)`);
      return true;
    }
    return false;
  }

  function placeLabels() {
    const near = shared.uFogNear.value;
    const far = shared.uFogFar.value;
    const fade = (1 - shared.uDim.value * 0.9) * shared.uIntro.value ** 2;
    // Em repouso, no máximo 3 âncoras com nome (as mais próximas), legíveis
    // (opacidade ≥ 0,55), a 24 px da borda e fora dos CTAs e do header.
    // Rótulos do ranking: em vez de sumir quando falta espaço (faixa livre estreita ao lado
    // da gaveta), tentam o outro lado do nó, depois 26 px acima/abaixo e, por fim, a forma
    // abreviada "#n nome… · pts" e, por fim, a compacta "#n · pts". Na ordem do ranking: o nó
    // clicado (◆) escolhe primeiro. Faixa livre estreita (ex. 1024 com a gaveta): do 5º em
    // diante, começa direto na forma abreviada (o nome nunca some de saída).
    // Margem segura de 24 px da borda da tela e da gaveta.
    const narrow = edge() < 600;
    // 2ª passada dos cinco primeiros: podem descer até rente à barra de controles (desktop,
    // a área livre termina 48 px acima dela), nunca sobre ela nem sobre a folha do celular.
    // Fechado (repouso com acesos): nunca rente à barra de controles e à legenda.
    const passLow = !focusing
      ? height - 136
      : insets.bottom > 0
        ? height * (1 - insets.bottom) + (insets.right > 0 ? 30 : -6)
        : height - 20;
    // Gaveta aberta: cada resultado listado no terminal tem a sua etiqueta no grafo. O que
    // não couber (ou cair fora da área livre) vira uma pílula compacta presa à borda, com
    // seta para o lado do nó ("← #4 · 120"), em vez de sumir.
    const pinEdge = focusing && litRanked && insets.right + insets.bottom + insets.top > 0 && !explore;
    litBox.length = 0;
    for (let k = 0; k < LIT_MAX; k++) {
      const el = litEls[k];
      const i = litOrder[k];
      if (i === undefined || !litFull[k]) {
        putO(el, "0");
        continue;
      }
      const top = litRanked && litRank[k] <= 5;
      // Fechado com acesos (repouso): só a etiqueta do ◆ fica, e só fora da coluna do texto
      // (r5: "#5" encostava no h1 ao fechar e, sem o ◆, as etiquetas perdiam a referência).
      if (quiet && litRanked && litRank[k] !== 0) {
        putO(el, "0");
        litMode[k] = -1;
        continue;
      }
      if (!vis[i]) {
        if (!(pinEdge && top && dep[i] > 0.1 && edgePill(k, i))) putO(el, "0");
        continue;
      }
      let px = 0;
      let py = 0;
      let mode = -1;
      // Posição no ranking (◆ = 0): etiqueta sem nome não existe (um "#8" solto parece selo
      // vazio). Faixa estreita (ex. 1024 com a gaveta): só ◆ e #1–#4 ganham etiqueta; os
      // demais ficam no ponto aceso e na lista do terminal. ◆ e #1–#5 (os cinco que o terminal
      // lista) nunca somem: tentam mais longe do nó, ignoram a faixa da barra, descem para a
      // forma compacta "#5 · 120" e, por fim, viram pílula na borda.
      if (narrow && litRanked && !top) {
        putO(el, "0");
        litMode[k] = -1;
        continue;
      }
      const dys = top ? LIT_DY_TOP : LIT_DY;
      for (let pass = 0; pass < (top && !quiet ? 2 : 1) && mode < 0; pass++)
      for (let m = 0; m < (top ? 3 : 2) && mode < 0; m++) {
        const text = m === 0 ? litFull[k] : m === 1 ? litMid[k] : litShort[k];
        if (!text) continue;
        // Largura com folga (11 px de mono ≈ 6,6 px por caractere, mais a reserva da fonte de
        // fallback, o padding e a borda) e, entre caixas, 10 px na horizontal e 10 px na
        // vertical (10 px): duas etiquetas nunca encostam (r8: "#5" colado em "#1" a 1024).
        const w = Math.min(352, text.length * 7.1 + 22);
        for (const dy of dys) {
          const y = sy[i] + dy;
          for (const side of [1, -1]) {
            let x = side > 0 ? sx[i] + 14 : sx[i] - 14 - w;
            const want = x;
            // Sempre inteira na área visível: 24 px da borda da tela e da gaveta.
            x = Math.max(LIT_EDGE, Math.min(x, edge() - LIT_EDGE - w));
            if (x < LIT_EDGE) continue;
            // Presa pela borda a mais de 80 px do nó, a etiqueta parece de outro ponto: tenta
            // o outro lado, outra altura ou a forma mais curta; sem lugar, vira pílula com seta
            // (r5: "#3" colada à borda esquerda, longe do nó, sem ligação visível).
            if (Math.abs(x - want) > 80) continue;
            // 2ª passada (só os cinco primeiros): a faixa da barra não barra mais; header,
            // bordas e as outras etiquetas continuam barrando.
            if (pass === 0 ? labelBlocked(x, y) || hitsAvoid(x, y - 10, x + w, y + 10) : y < 8 || y > passLow || hitsAvoid(x, y - 10, x + w, y + 10))
              continue;
            let clash = false;
            for (let b = 0; b < litBox.length; b += 4)
              if (x < litBox[b + 2] + 10 && x + w + 10 > litBox[b] && y - 10 - 10 < litBox[b + 3] && y + 11 + 10 > litBox[b + 1]) {
                clash = true;
                break;
              }
            if (clash) continue;
            px = x;
            py = y;
            mode = m;
            litBox.push(x, y - 10, x + w, y + 11);
            break;
          }
          if (mode >= 0) break;
        }
      }
      // Nó sob a gaveta ou fora da área livre: a etiqueta presa na borda já não aponta para ele.
      const outside = sx[i] < 0 || sx[i] > edge() || sy[i] < 0 || sy[i] > height;
      if (mode < 0 || (outside && pinEdge && top)) {
        if (!(pinEdge && top && edgePill(k, i))) putO(el, "0");
        continue;
      }
      if (litMode[k] !== mode) {
        litMode[k] = mode;
        el.textContent = mode === 0 ? litFull[k] : mode === 1 ? litMid[k] : litShort[k];
      }
      putO(el, Math.min(1, lit[i] * 1.3).toFixed(2));
      putT(el, `translate(${Math.round(px)}px, ${Math.round(py - 10)}px)`);
    }
    // Primeiro as etiquetas do ranking (elas mandam); depois as âncoras de repouso, que cedem.
    const rankedLit = litRanked && litBox.length > 0 && !quiet;
    hubShown.length = 0;
    for (let k = 0; k < hubEls.length; k++) {
      const i = hubIdx[k];
      const fog = vis[i] ? Math.min(1, Math.max(0, (far - dep[i]) / (far - near))) : 0;
      const x = sx[i] + 10;
      const w = labelW(i);
      // Consulta com ranking na tela: as âncoras de repouso saem (cruzavam as etiquetas acesas).
      // Fora dela, uma âncora que cruze uma etiqueta acesa (12 px de folga) também sai.
      let clash = rankedLit;
      for (let b = 0; !clash && b < litBox.length; b += 4)
        clash = x < litBox[b + 2] + 12 && x + w + 12 > litBox[b] && sy[i] - 21 < litBox[b + 3] && sy[i] + 21 > litBox[b + 1];
      const ok =
        !clash &&
        fog > 0.25 &&
        !labelBlocked(x, sy[i]) &&
        x + w < edge() - 24 &&
        x > 24 &&
        !hitsAvoid(x, sy[i] - 9, x + w, sy[i] + 9);
      hubFog[k] = ok ? fog : 0;
      if (ok) hubShown.push(k);
    }
    hubShown.sort((a, b) => hubFog[b] - hubFog[a]);
    if (hubShown.length > 3) hubShown.length = 3;
    for (let k = 0; k < hubEls.length; k++) {
      const i = hubIdx[k];
      const el = hubEls[k];
      const o = hubShown.includes(k) ? Math.max(0.55, Math.min(0.9, hubFog[k])) * fade : 0;
      putO(el, o < 0.06 ? "0" : o.toFixed(2));
      putT(el, `translate(${Math.round(sx[i] + 10)}px, ${Math.round(sy[i] - 9)}px)`);
    }
    placeZoomLabels(fade);
  }

  /**
   * Zoom semântico: acima de ~170% os nós mais próximos do ponteiro (ou do
   * centro) mostram a chave; acima de ~260%, os de maior grau no quadro.
   * Colisão simples por grade de 24 px; nada sobre o texto ou os controles.
   */
  /** Retângulos já ocupados por rótulos neste quadro (colisão simples). */
  const zlBox: number[] = [];
  const zlCand: number[] = [];
  const zlKeys = new Set<string>();
  function placeZoomLabels(fade: number) {
    const t = Math.min(1, Math.max(0, (level - 1.7) / 0.5)) * fade;
    if (t <= 0.02) {
      for (let k = 0; k < ZL_MAX; k++) {
        if (zlNode[k] !== -1) {
          zlNode[k] = -1;
          putO(zlEls[k], "0");
        }
      }
      return;
    }
    const fx = pointer.inside ? pointer.x : width / 2;
    const fy = pointer.inside ? pointer.y : height / 2;
    const wide = level > 2.6;
    zlCand.length = 0;
    for (let i = 0; i < N; i++) {
      if (!vis[i] || isHub[i] || lit[i] > 0.05 || i === hovered) continue;
      if (sx[i] < 0 || sx[i] > width || sy[i] < 0 || sy[i] > height) continue;
      zlCand.push(i);
    }
    const score = (i: number) => {
      const dx = sx[i] - fx;
      const dy = sy[i] - fy;
      const d = Math.sqrt(dx * dx + dy * dy);
      return wide ? d - degree[i] * 40 : d;
    };
    zlCand.sort((a, b) => score(a) - score(b));
    zlBox.length = 0;
    zlKeys.clear();
    // Âncoras e acesos visíveis também ocupam lugar.
    for (let k = 0; k < hubIdx.length; k++) {
      const i = hubIdx[k];
      if (vis[i]) zlBox.push(sx[i] + 6, sy[i] - 12, sx[i] + 10 + labelW(i), sy[i] + 8);
    }
    for (const i of litOrder) if (vis[i]) zlBox.push(sx[i] + 10, sy[i] - 14, sx[i] + 14 + labelW(i), sy[i] + 10);
    let n = 0;
    for (const i of zlCand) {
      if (n >= ZL_MAX) break;
      const x = sx[i] + 10;
      const y = sy[i] - 8;
      if (labelBlocked(x, y) || x + labelW(i) > edge() - 24 || hitsAvoid(x, y, x + labelW(i), y + 18)) continue;
      if (!wide && score(i) > Math.min(width, height) * 0.45) break;
      // Folga generosa em volta: rótulos vizinhos nunca encostam (o nome inteiro sai no hover).
      const x1 = x - 10;
      const y1 = y - 7;
      const x2 = x + labelW(i) + 12;
      const y2 = y + 23;
      let hit = false;
      for (let b = 0; b < zlBox.length; b += 4) {
        if (x1 < zlBox[b + 2] && x2 > zlBox[b] && y1 < zlBox[b + 3] && y2 > zlBox[b + 1]) {
          hit = true;
          break;
        }
      }
      // Chaves repetidas (o mesmo título em arquivos diferentes): um rótulo só.
      if (hit || zlKeys.has(data.nodes[i].key)) continue;
      zlKeys.add(data.nodes[i].key);
      zlBox.push(x1, y1, x2, y2);
      const el = zlEls[n];
      if (zlNode[n] !== i) {
        zlNode[n] = i;
        el.textContent = shortKey(data.nodes[i].key);
        el.style.setProperty("--kind", opts.colors[data.nodes[i].kind] ?? "#fff");
      }
      const fog = Math.min(1, Math.max(0, (shared.uFogFar.value - dep[i]) / (shared.uFogFar.value - shared.uFogNear.value)));
      putO(el, (t * (0.45 + 0.55 * fog)).toFixed(2));
      putT(el, `translate(${Math.round(x)}px, ${Math.round(y)}px)`);
      n++;
    }
    for (let k = n; k < ZL_MAX; k++) {
      if (zlNode[k] !== -1) {
        zlNode[k] = -1;
        putO(zlEls[k], "0");
      }
    }
  }

  function updateHover() {
    // Durante o deslize do foco, nenhum nó passa sob um ponteiro parado e acende um cartão
    // fora de contexto: o hover espera a câmera assentar.
    if (!pointer.inside || drag.moved || (camMoving && focusing)) {
      if (hovered >= 0) setHover(-1);
      return;
    }
    const i = pickNearest(sx, sy, vis, pointer.x, pointer.y, mobile ? 22 : 16);
    if (i !== hovered) setHover(i);
    if (hovered >= 0) showTooltip(opts.tooltip, data.nodes[hovered], sx[hovered], sy[hovered], opts);
  }

  function setHover(i: number) {
    if (hovered >= 0 && hovered !== sel) hover[hovered] = 0;
    hovered = i;
    if (i >= 0) hover[i] = 1;
    hoverAttr.needsUpdate = true;
    canvas.style.cursor = i >= 0 ? "pointer" : "grab";
    if (i < 0) showTooltip(opts.tooltip, null, 0, 0, opts);
    dirty = true;
  }

  function local(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  const onDown = (e: PointerEvent) => {
    if (zoomInput.down(e)) {
      drag.active = false;
      drag.moved = true;
      return;
    }
    const p = local(e);
    // Modo explorar: Shift, botão do meio ou direito arrastam a vista.
    if (explore && e.pointerType === "mouse" && (e.shiftKey || e.button === 1 || e.button === 2)) {
      Object.assign(panDrag, { active: true, id: e.pointerId, x: p.x, y: p.y });
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "move";
      return;
    }
    drag.active = true;
    drag.id = e.pointerId;
    drag.x = drag.sx = p.x;
    drag.y = drag.sy = p.y;
    drag.moved = false;
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    if (e.pointerType === "mouse") canvas.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (zoomInput.move(e)) return;
    const p = local(e);
    if (panDrag.active && e.pointerId === panDrag.id) {
      panBy(p.x - panDrag.x, p.y - panDrag.y);
      panDrag.x = p.x;
      panDrag.y = p.y;
      return;
    }
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    parallax.tx = (p.x / width - 0.5) * 2;
    parallax.ty = (p.y / height - 0.5) * 2;
    if (drag.active && e.pointerId === drag.id) {
      const dx = p.x - drag.x;
      const dy = p.y - drag.y;
      if (Math.abs(p.x - drag.sx) + Math.abs(p.y - drag.sy) > 6) drag.moved = true;
      if (drag.moved) {
        drag.vx = dx * 0.0055;
        drag.vy = e.pointerType === "mouse" || explore ? dy * 0.0055 : 0;
        // Com foco, o arrasto orbita em volta do ponto focado (ele fica no centro).
        rotateBy(drag.vx, drag.vy);
        canvas.style.cursor = "grabbing";
      }
      drag.x = p.x;
      drag.y = p.y;
    }
    dirty = true;
  };
  const onUp = (e: PointerEvent) => {
    if (zoomInput.up(e)) return;
    if (panDrag.active && e.pointerId === panDrag.id) {
      panDrag.active = false;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      canvas.style.cursor = "grab";
      return;
    }
    if (e.pointerId !== drag.id) return;
    const wasDrag = drag.moved;
    drag.active = false;
    drag.moved = false;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (!wasDrag) {
      const p = local(e);
      pointer.x = p.x;
      pointer.y = p.y;
      project();
      const i = pickNearest(sx, sy, vis, p.x, p.y, e.pointerType === "mouse" ? 16 : 26);
      if (i >= 0) opts.onNodeClick(data.nodes[i]);
    }
    if (e.pointerType !== "mouse") pointer.inside = false;
    canvas.style.cursor = "grab";
    dirty = true;
  };
  const onLeave = () => {
    pointer.inside = false;
    parallax.tx = parallax.ty = 0;
    setHover(-1);
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.style.cursor = "grab";

  const qa = new THREE.Quaternion();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const xAxis = new THREE.Vector3(1, 0, 0);
  function rotateBy(dx: number, dy: number) {
    qa.setFromAxisAngle(yAxis, dx);
    q.premultiply(qa);
    if (dy) {
      qa.setFromAxisAngle(xAxis, dy);
      q.premultiply(qa);
    }
  }

  /* --------------------------------------------------------------- loop */
  /**
   * Teto de ~60 quadros por segundo: em telas de 120/144 Hz o grafo (rotação lenta,
   * tudo amortecido) não ganha nada visível com o dobro de quadros, e a GPU
   * ficava 98% ocupada com a página parada. 12 ms deixa passar todo quadro a
   * 60 Hz e um sim, um não a 120 Hz.
   */
  const MIN_FRAME_MS = 12;
  function frame(now: number) {
    // Fora da tela (ou aba oculta) o laço para de vez: um rAF vazio a cada
    // quadro já obrigava a página inteira a rodar quadros na thread principal.
    if (!running) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    if (now - last < MIN_FRAME_MS && now >= last) return;
    // O carimbo do rAF pode vir antes de `last` (retomada): nunca anda para trás.
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    const t = (now - start) / 1000;
    let changed = dirty;

    if (!reduced) {
      if (motion) tAnim += dt;
      shared.uTime.value = tAnim;
      if (shared.uIntro.value < 1) shared.uIntro.value = Math.min(1, t / 2.2);
      if (!drag.active) {
        // Inércia do arrasto + rotação automática lenta (desligada na pausa).
        // Com foco, a rotação vira uma órbita mais lenta em volta do ponto focado.
        drag.vx *= 0.94;
        drag.vy *= 0.94;
        // Ao lado da gaveta, a órbita fica bem lenta: o clicado é o eixo e a constelação
        // acesa deriva sem sair do enquadramento.
        // Gaveta enquadrando (fora do explorar): sem giro, para o enquadramento calculado
        // valer até o próximo clique (r4: o giro levava os acesos para fora da faixa a 1024).
        const spin = focusing ? (insets.right + insets.bottom + insets.top > 0 ? (explore ? 0.015 : 0) : 0.035) : 0.07;
        rotateBy(drag.vx + (motion ? dt * spin : 0), drag.vy);
      }
      parallax.x += (parallax.tx - parallax.x) * easeK(dt, 3);
      parallax.y += (parallax.ty - parallax.y) * easeK(dt, 3);
      dust.rotation.y = tAnim * 0.008;
      changed = true;
    } else {
      parallax.x = 0;
      parallax.y = 0;
    }

    // Lima: interpolação suave rumo ao alvo.
    let litChanged = false;
    let anyLit = 0;
    const k = reduced ? 1 : easeK(dt, 5);
    for (let i = 0; i < N; i++) {
      const d = litTarget[i] - lit[i];
      if (Math.abs(d) > 0.002) {
        lit[i] += d * k;
        litChanged = true;
      } else if (d !== 0) {
        lit[i] = litTarget[i];
        litChanged = true;
      }
      if (lit[i] > anyLit) anyLit = lit[i];
    }
    if (litChanged) {
      litAttr.needsUpdate = true;
      data.edges.forEach(([a, b], i) => {
        const v = Math.min(lit[a], lit[b]) * 0.9 + Math.max(lit[a], lit[b]) * 0.25;
        eLit[i * 2] = v;
        eLit[i * 2 + 1] = v;
      });
      eLitAttr.needsUpdate = true;
      if (fLit && flowEdge && fLitAttr) {
        for (let i = 0; i < fLit.length; i++) fLit[i] = eLit[flowEdge[i] * 2] > 0.3 ? 1 : 0;
        fLitAttr.needsUpdate = true;
      }
      changed = true;
    }
    // Nó escolhido: o resto do grafo continua visível (só recua um pouco).
    const dimTarget = litTarget.some((v) => v > 0) ? (quiet ? 0.3 : sel >= 0 ? 0.4 : 1) : 0;
    const litAT = quiet ? 0.25 : 1;
    if (shared.uLitA.value !== litAT) {
      const nx = reduced ? litAT : shared.uLitA.value + (litAT - shared.uLitA.value) * easeK(dt, 4);
      shared.uLitA.value = Math.abs(nx - litAT) < 0.002 ? litAT : nx;
      changed = true;
    }
    const dimNext = reduced ? dimTarget : shared.uDim.value + (dimTarget - shared.uDim.value) * easeK(dt, 4);
    if (Math.abs(dimNext - shared.uDim.value) > 0.0005) changed = true;
    shared.uDim.value = dimNext;

    // Câmera: aproxima no foco e volta ao soltar (mola suave, sem tranco ao trocar de alvo).
    const fdt = reduced ? 1e3 : dt;
    // Gaveta aberta: o eixo da câmera vai para o centro da área livre (à esquerda dela no desktop, acima no celular).
    // Gaveta lateral (desktop) aberta sem nó escolhido (CTA, paleta): o texto do hero recua e o
    // grafo inteiro passa para o centro da área livre, à esquerda dela.
    const framed = (focusing || insets.right > 0) && insets.right + insets.bottom + insets.top > 0;
    const distT = focusing ? focusDist : baseDist;
    baseZ = dist.to(distT, fdt);
    for (let a = 0; a < 3; a++) pivot[a].to(focusing ? focusPt.getComponent(a) : 0, fdt);
    const offXT = framed ? (insets.right * width) / 2 : 0;
    const offYT = framed ? ((insets.bottom - insets.top) * height) / 2 : 0;
    offX.to(offXT, fdt);
    offY.to(offYT, fdt);
    const rigXT = framed ? 0 : rigXTarget;
    const rigYT = framed ? 0 : rigYTarget;
    rigXD.to(rigXT, fdt);
    rigYD.to(rigYT, fdt);
    if (
      dist.moving(distT) ||
      offX.moving(offXT) ||
      offY.moving(offYT) ||
      rigXD.moving(rigXT) ||
      rigYD.moving(rigYT) ||
      pivot.some((p, a) => p.moving(focusing ? focusPt.getComponent(a) : 0))
    ) {
      changed = true;
      camMoving = true;
    } else camMoving = false;
    const ox = Math.round(offX.x * 10) / 10;
    const oy = Math.round(offY.x * 10) / 10;
    if (ox !== viewOff.x || oy !== viewOff.y || width !== viewOff.w || height !== viewOff.h) {
      viewOff = { x: ox, y: oy, w: width, h: height };
      if (ox === 0 && oy === 0) camera.clearViewOffset();
      else camera.setViewOffset(width, height, ox, oy, width, height);
      changed = true;
    }
    // Zoom do usuário, amortecido e ancorado: o ponto sob o ponteiro fica parado.
    const prevLevel = level;
    level += (levelTarget - level) * (reduced ? 1 : easeK(dt, zoomInput.pinching() ? 22 : 9));
    if (Math.abs(levelTarget - level) < 0.0005) level = levelTarget;
    if (level !== prevLevel) {
      const hPrev = tanHalf * (baseZ / prevLevel);
      const hNext = tanHalf * (baseZ / level);
      pan.x += anchor.x * (hPrev - hNext) * camera.aspect;
      pan.y += anchor.y * (hPrev - hNext);
      changed = true;
    }
    if (panHome) {
      const pk = reduced ? 1 : easeK(dt, 4);
      pan.x -= pan.x * pk;
      pan.y -= pan.y * pk;
      if (Math.abs(pan.x) + Math.abs(pan.y) < 0.001) {
        pan.x = pan.y = 0;
        panHome = false;
      }
      changed = true;
    }
    const lim = 18;
    pan.x = Math.max(-lim, Math.min(lim, pan.x));
    pan.y = Math.max(-lim, Math.min(lim, pan.y));
    if (Math.abs(camera.position.x - pan.x) + Math.abs(camera.position.y - pan.y) > 0.0001) changed = true;
    camera.position.x = pan.x;
    camera.position.y = pan.y;
    const z = baseZ / level;
    if (Math.abs(z - camera.position.z) > 0.001) changed = true;
    camera.position.z = z;
    shared.uFogNear.value = z - 8;
    shared.uFogFar.value = z + 12;
    rig.position.x = rigXD.x;
    rig.position.y = rigYD.x;
    // Parallax só no enquadramento padrão: com zoom ele tiraria o ponto do lugar.
    const px = explore || level > 1.05 ? 0 : 1;
    rig.rotation.y = parallax.x * 0.12 * px;
    rig.rotation.x = parallax.y * 0.08 * px;
    graph.quaternion.copy(q);
    // O ponto focado fica na origem do rig: girar o grafo é orbitar em volta dele.
    pivotW.set(pivot[0].x, pivot[1].x, pivot[2].x).applyQuaternion(q).negate();
    graph.position.copy(pivotW);

    // Com zoom, os pontos crescem pela perspectiva: compensa o tamanho e o bloom
    // para o fundo não virar névoa.
    shared.uScale.value = 175 / Math.pow(level, 0.55);
    // Os fios fracos entre tipos somam névoa quando ocupam a tela toda.
    shared.uBoost.value = (mobile ? 1.25 : 1) / Math.pow(level, 1.4);
    // Com o compositor, a cor de limpeza sai mais clara (névoa cinza-azulada).
    // No enquadramento do hero ela faz parte do visual; com zoom ou no modo
    // explorar o grafo ocupa a tela toda, então o fundo escurece aos poucos.
    if (composer) {
      const k = explore ? 1 : Math.min(1, Math.max(0, (level - 1) / 1.2));
      if (Math.abs(k - clearMix) > 0.002) {
        clearMix += (k - clearMix) * (reduced ? 1 : easeK(dt, 4));
        clearTmp.setHex(0x05060b).lerp(BLACK, clearMix);
        renderer.setClearColor(clearTmp, 1);
        changed = true;
      }
    }
    if (bloom) {
      // Ranking curto: os acesos brilham mais. Busca ampla: menos bloom, para não tingir a tela.
      bloom.strength = (0.95 + anyLit * (shared.uLitK.value < 1 ? -0.4 : quiet ? 0 : 0.3)) / Math.pow(level, 1.3);
      bloom.threshold = Math.min(0.5, 0.12 + (level - 1) * 0.14);
    }
    // Em repouso a trilha só esmaece (o fluxo animado sai de cena): ficam os nós acesos e
    // o caminho entre eles, fraco.
    // Em repouso (terminal fechado), a trilha fica a 0,35: o fio entre os acesos continua legível.
    const pathT = litRanked && litOrder.length > 1 ? anyLit * (quiet ? 0.35 : 1) : 0;
    if (Math.abs(uPath.value - pathT) > 0.002) {
      uPath.value += (pathT - uPath.value) * (reduced ? 1 : easeK(dt, 4));
      changed = true;
    }

    if (!changed) return;
    scene.updateMatrixWorld();
    project();
    if (pathPairs.length) quietPath();
    placeLabels();
    updateHover();
    if (composer) composer.render();
    else renderer.render(scene, camera);
    dirty = false;
  }
  // Shaders da cena compilados antes do primeiro quadro, em paralelo
  // (KHR_parallel_shader_compile): o primeiro desenho travava o boot ~300 ms.
  // O canvas ainda está transparente (fade do hero), então esperar não se vê.
  let started = false;
  const startLoop = () => {
    if (started || disposed) return;
    started = true;
    last = start = performance.now();
    raf = requestAnimationFrame(frame);
  };
  // Com o bloom, a cena desenha num render target (linear), não na tela: o programa
  // compilado para a tela (sRGB) não servia, e o primeiro composer.render() recompilava
  // tudo em síncrono (um quadro de ~60–90 ms no meio da entrada do hero). Por isso cada
  // material compila com o destino que vai usar: a cena e os passes intermediários do
  // bloom num render target; a saída na tela, já com os defines que o OutputPass põe no
  // primeiro render (sRGB, sem tone mapping).
  const compileTo = (target: THREE.WebGLRenderTarget | null, sc: THREE.Object3D) => {
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    const p = renderer.compileAsync(sc, camera);
    renderer.setRenderTarget(prev);
    return p;
  };
  let passScene: THREE.Scene | null = null;
  let disposeWarm = () => {};
  const warm: Promise<unknown>[] = [compileTo(composer ? composer.renderTarget1 : null, scene)];
  if (composer) {
    const output = composer.passes.find((p): p is OutputPass => p instanceof OutputPass);
    const toScreen = new Set<THREE.Material>();
    if (output) {
      const o = output as unknown as { material: THREE.ShaderMaterial; _outputColorSpace: string | null; _toneMapping: number | null };
      o._outputColorSpace = renderer.outputColorSpace;
      o._toneMapping = renderer.toneMapping;
      o.material.defines = {};
      if (THREE.ColorManagement.getTransfer(renderer.outputColorSpace) === THREE.SRGBTransfer) o.material.defines.SRGB_TRANSFER = "";
      o.material.needsUpdate = true;
      toScreen.add(o.material);
    }
    const toTarget = new Set<THREE.Material>();
    const take = (v: unknown) => {
      if (v instanceof THREE.Material && !toScreen.has(v)) toTarget.add(v);
      else if (Array.isArray(v)) v.forEach((x) => x instanceof THREE.Material && !toScreen.has(x) && toTarget.add(x));
    };
    for (const pass of [...composer.passes, composer.copyPass]) Object.values(pass).forEach(take);
    const quad = new THREE.PlaneGeometry(2, 2);
    const sceneOf = (mats: Set<THREE.Material>) => {
      const sc = new THREE.Scene();
      mats.forEach((m) => {
        const mesh = new THREE.Mesh(quad, m);
        mesh.frustumCulled = false;
        sc.add(mesh);
      });
      return sc;
    };
    const a = sceneOf(toTarget);
    const b = sceneOf(toScreen);
    passScene = a;
    warm.push(
      Promise.all([compileTo(composer.renderTarget1, a), compileTo(null, b)]).finally(() => {
        b.clear();
      }),
    );
    disposeWarm = () => {
      a.clear();
      quad.dispose();
    };
  }
  // Depois da compilação, o resto do custo do primeiro quadro (alocar os render targets do
  // bloom e subir os buffers da cena para a GPU) vai em tarefas separadas, uma por vez, antes
  // do laço: nenhuma delas chega perto do quadro de ~40–70 ms que o primeiro render custava.
  const nextTask = (fn: () => void) => setTimeout(() => (disposed || started ? undefined : fn()), 0);
  const warmUpload = () => {
    if (!composer) return startLoop();
    const targets: THREE.WebGLRenderTarget[] = [composer.renderTarget1, composer.renderTarget2];
    if (bloom) {
      const bl = bloom as unknown as { renderTargetBright: THREE.WebGLRenderTarget; renderTargetsHorizontal: THREE.WebGLRenderTarget[]; renderTargetsVertical: THREE.WebGLRenderTarget[] };
      targets.push(bl.renderTargetBright, ...bl.renderTargetsHorizontal, ...bl.renderTargetsVertical);
    }
    targets.forEach((t) => renderer.initRenderTarget(t));
    nextTask(() => {
      // Um desenho da cena num alvo de 1×1: sobe vértices e atributos sem rasterizar nada.
      const tiny = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(tiny);
      renderer.render(scene, camera);
      renderer.setRenderTarget(prev);
      nextTask(() => {
        // Os quads do bloom uma vez no mesmo alvo: o primeiro uso de cada programa (link e
        // validação no driver) sai do quadro visível.
        if (passScene) {
          renderer.setRenderTarget(tiny);
          renderer.render(passScene, camera);
          renderer.setRenderTarget(prev);
        }
        tiny.dispose();
        disposeWarm();
        nextTask(startLoop);
      });
    });
  };
  Promise.all(warm).then(() => nextTask(warmUpload), startLoop);
  const startGuard = setTimeout(startLoop, 1200);
  opts.onReady?.();

  const api: GraphEngine = {
    setLit,
    select,
    zoomBy(factor, at) {
      zoomAt(factor, at?.x ?? width / 2, at?.y ?? height / 2);
    },
    resetView() {
      levelTarget = 1;
      panHome = true;
      drag.vx = drag.vy = 0;
      if (reduced) {
        level = 1;
        pan.x = pan.y = 0;
      }
      report();
      dirty = true;
    },
    setExplore(on) {
      explore = on;
      if (!on && levelTarget > ZOOM_MAX) {
        levelTarget = ZOOM_MAX;
        report();
      }
      canvas.style.touchAction = on ? "none" : "";
      resize();
      dirty = true;
    },
    setInsets(next) {
      const changed = next.right !== insets.right || next.bottom !== insets.bottom || next.top !== insets.top;
      Object.assign(insets, next);
      // A gaveta assentou depois do clique: refaz o enquadramento com a área livre real.
      if (changed && sel >= 0 && focusing && selRanked.length) frameSelection();
      else if (changed && sel < 0 && focusing && litRanked && litOrder.length && next.right + next.bottom + next.top > 0)
        frameSelection(litOrder[0], litOrder);
      dirty = true;
    },
    setRunning(r: boolean) {
      if (r && !running) last = performance.now();
      running = r;
      dirty = true;
      if (r && started && !raf && !disposed) raf = requestAnimationFrame(frame);
      // Voltou para a tela: as posições dos CTAs/header podem ter mudado.
      if (r) onAvoid();
    },
    setMotion(on: boolean) {
      motion = on;
      dirty = true;
    },
    setQuiet(on: boolean) {
      if (quiet === on) return;
      quiet = on;
      if (pathFlow) pathFlow.visible = !on;
      if (on) {
        // Volta ao enquadramento do hero: o grafo à direita, a coluna de texto limpa.
        focusing = false;
        levelTarget = 1;
        panHome = true;
        report();
      }
      dirty = true;
    },
    dispose() {
      disposed = true;
      clearTimeout(startGuard);
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("dblclick", onDblClick);
      canvas.removeEventListener("contextmenu", onContext);
      zoomInput.dispose();
      cancelAnimationFrame(avoidRaf);
      window.removeEventListener("scroll", onScrollAvoid);
      window.removeEventListener("resize", onAvoid);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | undefined;
        mat?.dispose();
      });
      composer?.dispose();
      layer.replaceChildren();
      renderer.dispose();
    },
  };
  return api;
}
