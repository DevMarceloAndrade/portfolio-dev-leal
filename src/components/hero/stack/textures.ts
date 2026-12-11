/**
 * Texturas procedurais das placas (canvas 2D, geradas no cliente, uma por ociosidade).
 *
 * Canais (o shader da placa decodifica):
 *  - R: intensidade do traço estático (circuito, réguas, cantoneiras, texto gravado);
 *  - G: fase do fluxo (0 = sem fluxo; 3..255 = posição ao longo do caminho; o shader corre
 *       pulsos por ela);
 *  - B: id de célula 1..254 (pisca no shader) ou 255 = acento lima estático.
 *
 * Mapeamento: pixel (px, py) da textura ↔ mundo x = px/TEX·S − S/2, z = py/TEX·S − S/2
 * (face de cima da BoxGeometry com flipY). O canto de trás da placa é o topo-esquerdo.
 *
 * Texto gravado é decorativo (as etiquetas acessíveis carregam a informação) e vem de
 * `archStack.layers[i].plate` / `tools`. Ordem de `plate.labels` por camada:
 *  - agents: [hub, linha de hooks, matriz de estado]
 *  - mcp:    [barramento, sandbox, escada de hooks, staging]
 *  - memory: [notas, staging, MR, FTS5 (base), FTS5 (cilindro)]
 *  - rag:    [índice, top-k, orçamento, extratores, 4 estágios..., unidade]
 */
import type { StackLayer } from "@/content/hero";
import { BEAMS, HALF, S } from "./layers";

export type PlateTex = {
  canvas: HTMLCanvasElement;
  /** Pontos de interesse em coordenadas de mundo (x, z) para as estruturas 3D. */
  points: Record<string, [number, number][]>;
};

const TAU = Math.PI * 2;

function mulberry(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = {
  g: CanvasRenderingContext2D;
  N: number;
  u: number;
  r: () => number;
  font: string;
};

const R = (v: number) => `rgb(${Math.max(0, Math.min(255, v | 0))},0,0)`;
const ACC = (v: number) => `rgb(${Math.max(0, Math.min(255, v | 0))},0,255)`;

function makeCtx(N: number, seed: number, font: string): Ctx & { c: HTMLCanvasElement } {
  const c = document.createElement("canvas");
  c.width = c.height = N;
  // memória da CPU (não acelerada) e opaco: o upload para a GPU vira uma cópia direta, sem
  // ler de volta da GPU nem desfazer a pré-multiplicação pixel a pixel
  const g = c.getContext("2d", { alpha: false, willReadFrequently: true })!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, N, N);
  g.globalCompositeOperation = "lighter";
  g.lineCap = "square";
  g.lineJoin = "miter";
  return { c, g, N, u: N / 1024, r: mulberry(seed), font };
}

/** Mundo (x, z) → pixel. */
const w2p = (N: number, v: number) => ((v + HALF) / S) * N;
/** Pixel → mundo. */
const p2w = (N: number, p: number) => (p / N) * S - HALF;

function line(k: Ctx, pts: [number, number][], w: number, v: number, dash?: number[]) {
  const { g, u } = k;
  g.strokeStyle = R(v);
  g.lineWidth = w * u;
  g.setLineDash(dash ? dash.map((d) => d * u) : []);
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x * u, y * u) : g.moveTo(x * u, y * u)));
  g.stroke();
  g.setLineDash([]);
}
function rect(k: Ctx, x: number, y: number, w: number, h: number, lw: number, v: number, dash?: number[]) {
  const { g, u } = k;
  g.strokeStyle = R(v);
  g.lineWidth = lw * u;
  g.setLineDash(dash ? dash.map((d) => d * u) : []);
  g.strokeRect(x * u, y * u, w * u, h * u);
  g.setLineDash([]);
}
function fill(k: Ctx, x: number, y: number, w: number, h: number, v: number) {
  k.g.fillStyle = R(v);
  k.g.fillRect(x * k.u, y * k.u, Math.max(1, w * k.u), Math.max(1, h * k.u));
}
function accent(k: Ctx, x: number, y: number, w: number, h: number, v: number) {
  k.g.save();
  k.g.globalCompositeOperation = "source-over";
  k.g.fillStyle = ACC(v);
  k.g.fillRect(x * k.u, y * k.u, Math.max(1, w * k.u), Math.max(1, h * k.u));
  k.g.restore();
}
function cell(k: Ctx, x: number, y: number, w: number, h: number) {
  k.g.fillStyle = `rgb(0,0,${1 + Math.floor(k.r() * 253)})`;
  k.g.fillRect(Math.round(x * k.u), Math.round(y * k.u), Math.max(1, Math.round(w * k.u)), Math.max(1, Math.round(h * k.u)));
}
function text(k: Ctx, s: string, x: number, y: number, size: number, v: number, align: CanvasTextAlign = "left", weight = 600) {
  const { g, u } = k;
  g.fillStyle = R(v);
  g.font = `${weight} ${size * u}px ${k.font}`;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillText(s, x * u, y * u);
}
function ring(k: Ctx, x: number, y: number, rad: number, lw: number, v: number, dash?: number[]) {
  const { g, u } = k;
  g.strokeStyle = R(v);
  g.lineWidth = lw * u;
  g.setLineDash(dash ? dash.map((d) => d * u) : []);
  g.beginPath();
  g.arc(x * u, y * u, rad * u, 0, TAU);
  g.stroke();
  g.setLineDash([]);
}
function via(k: Ctx, x: number, y: number, rad: number, v: number) {
  ring(k, x, y, rad, 1.8, v);
  fill(k, x - 1.5, y - 1.5, 3, 3, v);
}

/** Caminho com fase crescente no canal G (o shader corre pulsos ao longo dela). */
function flow(k: Ctx, pts: [number, number][], w: number, base = 150, p0 = 0, p1 = 1) {
  line(k, pts, w, base);
  const { g, u } = k;
  const seg: number[] = [];
  let L = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
    seg.push(d);
    L += d;
  }
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]!;
    const [bx, by] = pts[i]!;
    const n = Math.max(1, Math.ceil(seg[i - 1]! / 1.5));
    for (let s = 0; s < n; s++) {
      const t = s / n;
      const ph = p0 + ((acc + seg[i - 1]! * t) / L) * (p1 - p0);
      g.fillStyle = `rgb(0,${Math.max(3, Math.round(ph * 255))},0)`;
      g.fillRect(Math.round((ax + (bx - ax) * t - w / 2) * u), Math.round((ay + (by - ay) * t - w / 2) * u), Math.ceil(w * u), Math.ceil(w * u));
    }
    acc += seg[i - 1]!;
  }
}

/** Roteamento a 45° (estilo PCB): reto até alinhar a diagonal, depois diagonal. */
function route45(a: [number, number], b: [number, number]): [number, number][] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  const m: [number, number] = adx > ady ? [a[0] + Math.sign(dx) * (adx - ady), a[1]] : [a[0], a[1] + Math.sign(dy) * (ady - adx)];
  return [a, m, b];
}

/** Trilhas de PCB aleatórias (reta + chanfro de 45°) terminando em via. */
function traces(k: Ctx, n: number, avoid?: (x: number, y: number) => boolean) {
  const clamp = (v: number) => Math.max(60, Math.min(964, v));
  for (let i = 0; i < n; i++) {
    let x = 70 + k.r() * 884;
    let y = 120 + k.r() * 830;
    if (avoid?.(x, y)) continue;
    const pts: [number, number][] = [[x, y]];
    let dir = Math.floor(k.r() * 4);
    const segs = 2 + Math.floor(k.r() * 3);
    for (let s = 0; s < segs; s++) {
      const L = 30 + k.r() * 120;
      const d = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const)[dir]!;
      x = clamp(x + d[0] * L);
      y = clamp(y + d[1] * L);
      pts.push([x, y]);
      const L2 = 10 + k.r() * 26;
      const d2 = ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const)[Math.floor(k.r() * 4)]!;
      x = clamp(x + d2[0] * L2);
      y = clamp(y + d2[1] * L2);
      pts.push([x, y]);
      dir = (dir + (k.r() < 0.5 ? 1 : 3)) % 4;
    }
    line(k, pts, 1.6 + k.r() * 1.8, 60 + k.r() * 70);
    via(k, x, y, 5.5, 150);
    via(k, pts[0]![0], pts[0]![1], 4, 110);
  }
}

function matrix(k: Ctx, x: number, y: number, cols: number, rows: number, c: number, gap: number, dens: number) {
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      if (k.r() < dens) cell(k, x + i * (c + gap), y + j * (c + gap), c, c);
      else fill(k, x + i * (c + gap) + c / 2 - 1, y + j * (c + gap) + c / 2 - 1, 2, 2, 40);
    }
}

/**
 * Bloco de LEDs de alto contraste (células de ≥ 11 texels: ainda leem a 1×, onde a
 * textura de 1024 cai para ~260 px de lado). Moldura forte + células que piscam.
 */
function leds(k: Ctx, x: number, y: number, cols: number, rows: number, c: number, gap: number, dens = 0.62) {
  const w = cols * (c + gap) - gap;
  const h = rows * (c + gap) - gap;
  rect(k, x - 7, y - 7, w + 14, h + 14, 2.6, 230);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const px = x + i * (c + gap);
      const py = y + j * (c + gap);
      if (k.r() < dens) cell(k, px, py, c, c);
      else rect(k, px + 1, py + 1, c - 2, c - 2, 1.4, 120);
    }
}

/** Fileira de pinos/conectores largos ao longo de uma borda (lê a 1× como um pente claro). */
function pads(k: Ctx, x0: number, y0: number, n: number, step: number, w: number, h: number, vertical = false) {
  for (let i = 0; i < n; i++) {
    const x = vertical ? x0 : x0 + i * step;
    const y = vertical ? y0 + i * step : y0;
    fill(k, x, y, w, h, i % 4 === 0 ? 245 : 190);
  }
}

type Steps<R> = Generator<void, R, void>;

/** Base comum: grade fina + maior, moldura dupla, réguas com coordenadas, cantoneiras, título, série. */
function* base(k: Ctx, idx: string, title: string, sub: string): Steps<void> {
  // grade fina de pontos e grade maior
  for (let y = 48; y < 980; y += 24) for (let x = 48; x < 980; x += 24) fill(k, x, y, 1.6, 1.6, 30);
  for (let p = 128; p < 1000; p += 128) {
    line(k, [[40, p], [984, p]], 1, 16);
    line(k, [[p, 40], [p, 984]], 1, 16);
  }
  rect(k, 18, 18, 988, 988, 2.4, 150);
  rect(k, 34, 34, 956, 956, 1.2, 60, [7, 6]);
  yield;
  // réguas com coordenadas
  for (let i = 0; i <= 64; i++) {
    const p = 48 + i * (928 / 64);
    const big = i % 8 === 0;
    const L = big ? 13 : 5;
    fill(k, p, 34, 1.4, L, big ? 170 : 80);
    fill(k, p, 990 - L, 1.4, L, big ? 170 : 80);
    fill(k, 34, p, L, 1.4, big ? 170 : 80);
    fill(k, 990 - L, p, L, 1.4, big ? 170 : 80);
    if (big && i > 0 && i < 64) {
      const lbl = String(i / 8).padStart(2, "0");
      text(k, lbl, p, 58, 10, 110, "center", 500);
      text(k, lbl, 60, p, 10, 110, "center", 500);
    }
  }
  yield;
  // cantoneiras luminosas
  for (const [x, y, sx, sy] of [
    [10, 10, 1, 1],
    [1014, 10, -1, 1],
    [10, 1014, 1, -1],
    [1014, 1014, -1, -1],
  ] as const) {
    line(k, [[x, y + 58 * sy], [x, y], [x + 58 * sx, y]], 5, 255);
    fill(k, x + 14 * sx - 3, y + 14 * sy - 3, 6, 6, 220);
  }
  // título gravado
  text(k, idx, 84, 96, 44, 200, "left", 700);
  text(k, title, 150, 86, 20, 170);
  text(k, sub, 150, 110, 14, 110, "left", 500);
  // série
  k.g.save();
  k.g.translate(975 * k.u, 900 * k.u);
  k.g.rotate(-Math.PI / 2);
  text(k, `L${idx} · ${Math.floor(k.r() * 0xffffff).toString(16).toUpperCase().padStart(6, "0")} · REV.C`, 0, 0, 11, 90, "left", 500);
  k.g.restore();
  yield;
  // vias das colunas de luz (assadas: o shader não percorre colunas por pixel)
  for (const [bx, bz] of BEAMS) {
    const px = Math.round(w2p(1024, bx));
    const py = Math.round(w2p(1024, bz));
    ring(k, px, py, 20, 2.4, 210);
    ring(k, px, py, 34, 1.2, 90, [4, 5]);
    fill(k, px - 3, py - 3, 6, 6, 255);
  }
}

/* ------------------------------------------------------------------ camadas */

function* agents(k: Ctx, L: StackLayer): Steps<Record<string, [number, number][]>> {
  const cx = 512;
  const cy = 512;
  // a placa do topo é a mais limpa e luminosa (como vidro claro): pouca trilha solta, a
  // densidade fica em MCP, Memória e RAG
  traces(k, 9, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    return d < 430 && d > 60;
  });
  yield;
  for (const [rad, v, d] of [
    [70, 220],
    [98, 110, [4, 6]],
    [160, 70, [2, 8]],
    [262, 44, [1, 10]],
    [415, 40, [3, 12]],
  ] as [number, number, number[]?][])
    ring(k, cx, cy, rad, 2, v, d);
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * TAU;
    const r1 = 388;
    const r2 = i % 10 ? 398 : 412;
    line(k, [[cx + Math.cos(a) * r1, cy + Math.sin(a) * r1], [cx + Math.cos(a) * r2, cy + Math.sin(a) * r2]], i % 10 ? 1.2 : 2.2, i % 10 ? 60 : 170);
  }
  const nodes: [number, number][] = [];
  // nós dos 7 agentes: anel com a abreviação em mono minúsculo (cdx, agy, opc…), ligado ao
  // orquestrador por um barramento de 3 trilhas e aos vizinhos por uma órbita com pulsos.
  // Nada de ícone de "monitor": o motivo é a topologia, legível a 1×.
  const abbr = L.plate.nodes ?? L.tools.map((t) => t.slice(0, 3).toLowerCase());
  const RN = 320;
  const NR = 58;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU - Math.PI / 2;
    const x = cx + Math.cos(a) * RN;
    const y = cy + Math.sin(a) * RN;
    nodes.push([x, y]);
    // barramento hub → borda do nó (a trilha para no anel, não passa sob o rótulo)
    const ex = cx + Math.cos(a) * (RN - NR - 6);
    const ey = cy + Math.sin(a) * (RN - NR - 6);
    for (let o = -1; o <= 1; o++) {
      const off = o * 9;
      const px = -Math.sin(a) * off;
      const py = Math.cos(a) * off;
      const pts: [number, number][] = [
        [cx + Math.cos(a) * 72 + px, cy + Math.sin(a) * 72 + py],
        [ex + px, ey + py],
      ];
      if (o === 0) flow(k, pts, 3.2, 180, 0, 1);
      else line(k, pts, 1.4, 80);
    }
    via(k, ex, ey, 6, 220);
    ring(k, x, y, NR, 3.4, 235);
    ring(k, x, y, NR - 10, 1.2, 110, [3, 4]);
    // o escritor único da worktree leva o acento lima (4 marcas no anel)
    if (i === 0) for (let q = 0; q < 4; q++) {
      const qa = (q / 4) * TAU + TAU / 8;
      accent(k, x + Math.cos(qa) * (NR + 9) - 4, y + Math.sin(qa) * (NR + 9) - 4, 8, 8, 230);
    }
    text(k, abbr[i] ?? "", x, y + 2, 46, 255, "center", 700);
    text(k, i === 0 ? "write" : "read", x, y + NR + 22, 15, 150, "center", 600);
  }
  yield;
  // órbita entre agentes: arcos com fluxo, abertos na frente de cada nó
  const gapA = (NR + 10) / RN;
  for (let i = 0; i < 7; i++) {
    const a0 = (i / 7) * TAU - Math.PI / 2 + gapA;
    const a1 = ((i + 1) / 7) * TAU - Math.PI / 2 - gapA;
    const arc: [number, number][] = [];
    for (let s2 = 0; s2 <= 16; s2++) {
      const t = a0 + ((a1 - a0) * s2) / 16;
      arc.push([cx + Math.cos(t) * RN, cy + Math.sin(t) * RN]);
    }
    flow(k, arc, 1.8, 70, 0, 1);
  }
  // hub
  rect(k, cx - 44, cy - 44, 88, 88, 3, 255);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) cell(k, cx - 32 + i * 17, cy - 32 + j * 17, 12, 12);
  text(k, L.plate.labels[0] ?? "", cx, cy + 62, 13, 200, "center");
  // matrizes de estado nos cantos
  leds(k, 78, 846, 11, 6, 12, 5, 0.66);
  text(k, L.plate.labels[1] ?? "", 70, 818, 13, 190, "left", 600);
  text(k, L.plate.labels[2] ?? "", 792, 134, 12, 150, "left", 600);
  matrix(k, 800, 152, 14, 3, 8, 5, 0.5);
  // canto da frente: barras de carga por agente (7 barras grossas)
  for (let i = 0; i < 7; i++) {
    const len = 40 + ((i * 37) % 70);
    fill(k, 852, 852 + i * 16, 110, 9, 55);
    fill(k, 852, 852 + i * 16, len, 9, 215);
  }
  yield;
  return { nodes: nodes.map(([x, y]) => [p2w(1024, x), p2w(1024, y)]) };
}

function* mcp(k: Ctx, L: StackLayer): Steps<Record<string, [number, number][]>> {
  traces(k, 22, (x, y) => y > 380 && y < 700);
  yield;
  // sandbox tracejada
  rect(k, 74, 300, 876, 480, 2.4, 150, [12, 8]);
  text(k, L.plate.labels[1] ?? "", 90, 286, 14, 200);
  // barramento stdio: 8 trilhas com fluxo nos dois sentidos
  const busY = 520;
  for (let s = 0; s < 8; s++) {
    const y = busY + s * 12;
    flow(k, [[100, y], [924, y]], s % 3 === 0 ? 3 : 2, s % 3 === 0 ? 170 : 110, s % 2 ? 1 : 0, s % 2 ? 0 : 1);
  }
  text(k, L.plate.labels[0] ?? "", 104, 500, 14, 200);
  yield;
  // 3 chips (bloco 3D em cima) com pinos e derivações ao barramento
  const chips: [number, number][] = [];
  for (const x of [250, 512, 774]) {
    chips.push([x, 410]);
    rect(k, x - 66, 410 - 66, 132, 132, 2.6, 220);
    for (let s = 0; s < 11; s++) {
      const p = 410 - 56 + s * 11;
      fill(k, x - 78, p, 10, 4, 160);
      fill(k, x + 68, p, 10, 4, 160);
      fill(k, x - 56 + s * 11, 410 - 78, 4, 10, 160);
      fill(k, x - 56 + s * 11, 410 + 68, 4, 10, 160);
    }
    for (let o = -2; o <= 2; o++) {
      const tx = x + o * 14;
      flow(k, [[tx, 488], [tx, busY + (o + 2) * 24]], 2, 120, 0, 1);
      via(k, tx, busY + (o + 2) * 24, 4, 200);
    }
  }
  yield;
  // 4 portas (tools) com rótulo, ligadas ao barramento por baixo
  const ports: [number, number][] = [];
  for (let i = 0; i < 4; i++) {
    const x = 180 + i * 220;
    ports.push([x, 700]);
    rect(k, x - 50, 676, 100, 48, 2.2, 200);
    for (let s = 0; s < 3; s++) fill(k, x - 38, 686 + s * 10, 40 + k.r() * 30, 3, 120);
    text(k, L.tools[i] ?? "", x, 744, 14, 210, "center");
    flow(k, route45([x, 676], [x + 20, busY + 96]), 2, 120, 1, 0);
  }
  yield;
  // escada de hooks (7 níveis)
  const hy = 210;
  line(k, [[110, hy], [900, hy]], 2, 120);
  for (let i = 0; i < 7; i++) {
    const hx = 130 + i * 122;
    k.g.save();
    k.g.translate(hx * k.u, hy * k.u);
    k.g.rotate(Math.PI / 4);
    k.g.strokeStyle = R(210);
    k.g.lineWidth = 2 * k.u;
    k.g.strokeRect(-10 * k.u, -10 * k.u, 20 * k.u, 20 * k.u);
    k.g.restore();
    cell(k, hx - 4, hy - 4, 8, 8);
    text(k, `H${i + 1}`, hx, hy + 28, 11, 140, "center", 500);
  }
  text(k, L.plate.labels[2] ?? "", 110, hy - 32, 13, 190);
  // staging + recibos
  matrix(k, 120, 846, 34, 5, 9, 4, 0.66);
  text(k, L.plate.labels[3] ?? "", 120, 828, 12, 150, "left", 500);
  for (let i = 0; i < 6; i++) accent(k, 700 + i * 30, 826, 18, 6, 150);
  // conectores nas duas bordas da frente (portas físicas do servidor)
  pads(k, 112, 936, 31, 26, 13, 26);
  pads(k, 944, 236, 22, 26, 26, 13, true);
  return { chips: chips.map(([x, y]) => [p2w(1024, x), p2w(1024, y)]), ports: ports.map(([x, y]) => [p2w(1024, x), p2w(1024, y)]) };
}

function* memory(k: Ctx, L: StackLayer): Steps<Record<string, [number, number][]>> {
  traces(k, 20, (x, y) => x > 640 && y < 420);
  yield;
  // módulos (DIMM) com dedos de contato
  const dimms: [number, number][] = [];
  for (let i = 0; i < 4; i++) {
    const y = 170 + i * 78;
    dimms.push([300, y + 24]);
    rect(k, 96, y, 410, 48, 2.4, 210);
    for (let s = 0; s < 8; s++) rect(k, 108 + s * 49, y + 8, 40, 26, 1.2, 120);
    for (let x = 100; x < 500; x += 7) fill(k, x, y + 52, 3.5, 8, 110);
    text(k, `bank ${String.fromCharCode(65 + i)}`, 516, y + 24, 11, 140, "left", 500);
  }
  yield;
  // malha de notas (células piscam)
  const gx = 120;
  const gy = 520;
  // assinatura do Memory Bank: grade de registros (notas) com moldura forte, lida a 1× em
  // repouso, e uma linha em destaque (o registro que a busca FTS5 acabou de achar)
  rect(k, gx - 10, gy - 10, 18 * 21 + 16, 12 * 21 + 16, 2.8, 235);
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 18; i++) {
      rect(k, gx + i * 21, gy + j * 21, 16, 16, 1.6, 150);
      if (k.r() < 0.6) cell(k, gx + i * 21 + 2, gy + j * 21 + 2, 12, 12);
    }
  rect(k, gx - 4, gy + 5 * 21 - 4, 18 * 21 + 4, 24, 2.6, 255);
  for (let i = 0; i < 18; i += 2) accent(k, gx + i * 21 + 3, gy + 5 * 21 + 3, 10, 10, 200);
  text(k, L.plate.labels[0] ?? "", gx, gy - 24, 14, 220, "left", 700);
  yield;
  // staging por sessão (acento lima)
  const sx = 560;
  const sy = 560;
  rect(k, sx, sy, 380, 250, 2, 150, [10, 7]);
  for (let i = 0; i < 9; i++) accent(k, sx + 14 + i * 40, sy + 14, 26, 5, 170);
  text(k, L.plate.labels[1] ?? "", sx + 14, sy + 40, 13, 200);
  matrix(k, sx + 14, sy + 64, 26, 9, 9, 4.6, 0.6);
  text(k, L.plate.labels[2] ?? "", sx + 14, sy + 226, 12, 160, "left", 500);
  // MR diária: fluxo do staging para os bancos
  flow(k, route45([sx + 190, sy], [470, 170 + 3 * 78 + 60]), 2.6, 140, 0, 1);
  flow(k, route45([sx + 230, sy], [520, 190]), 1.8, 90, 0, 1);
  yield;
  // base do cilindro FTS5 (fundo-direita na tela)
  const cx = 790;
  const cy = 250;
  ring(k, cx, cy, 118, 2.6, 220);
  ring(k, cx, cy, 134, 1.4, 130, [6, 6]);
  ring(k, cx, cy, 150, 1.2, 90);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU;
    line(k, [[cx + Math.cos(a) * 140, cy + Math.sin(a) * 140], [cx + Math.cos(a) * (i % 4 ? 146 : 152), cy + Math.sin(a) * (i % 4 ? 146 : 152)]], 1.2, 130);
  }
  text(k, L.plate.labels[3] ?? "", cx, cy + 176, 13, 200, "center");
  // fileira de páginas de memória (blocos claros, cabeçalho cheio + 3 linhas)
  for (let i = 0; i < 9; i++) {
    const x = 96 + i * 94;
    rect(k, x, 852, 80, 84, 2.6, 225);
    fill(k, x + 6, 858, 68, 12, 200);
    for (let r2 = 0; r2 < 3; r2++) fill(k, x + 8, 882 + r2 * 16, 24 + ((i * 13 + r2 * 29) % 40), 6, 150);
    cell(k, x + 58, 910, 14, 14);
  }
  return { fts: [[p2w(1024, cx), p2w(1024, cy)]], dimms: dimms.map(([x, y]) => [p2w(1024, x), p2w(1024, y)]) };
}

/**
 * RAG como pipeline de verdade, em 4 quadrantes que convergem para o feixe do centro:
 * extract (documentos → chunks) → index (postings: faixa de barras finas por termo) →
 * rank (pontuação ordenada) → top-k (3 blocos realçados dentro do orçamento de tokens).
 * As etapas se ligam por trilhas com pulsos, e a última sobe para o feixe principal.
 */
function* rag(k: Ctx, L: StackLayer): Steps<Record<string, [number, number][]>> {
  const C = 512;
  traces(k, 14, (x, y) => Math.abs(x - C) < 150 || Math.abs(y - C) < 150);
  yield;
  // coletor no centro: anéis e 8 raios curtos (o feixe principal fura a placa aqui)
  ring(k, C, C, 58, 2.6, 220);
  ring(k, C, C, 76, 1.2, 110, [5, 5]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + TAU / 16;
    line(k, [[C + Math.cos(a) * 84, C + Math.sin(a) * 84], [C + Math.cos(a) * 104, C + Math.sin(a) * 104]], 2, 150);
  }

  // 1) extract: documentos fatiados em chunks (quadrante de baixo à esquerda)
  const ex = 70;
  const ey = 600;
  text(k, L.plate.labels[4] ?? "", ex, ey - 26, 15, 225, "left", 700);
  for (let i = 0; i < 5; i++) {
    const y = ey + i * 66;
    rect(k, ex, y, 104, 46, 2, 190);
    for (let s2 = 0; s2 < 3; s2++) fill(k, ex + 10, y + 10 + s2 * 11, 36 + k.r() * 50, 3, 120);
    // chunks: o documento vira 4 blocos com id (piscam)
    for (let c = 0; c < 4; c++) {
      rect(k, ex + 128 + c * 34, y + 9, 26, 28, 1.4, 150);
      cell(k, ex + 133 + c * 34, y + 14, 16, 18);
    }
    flow(k, [[ex + 104, y + 23], [ex + 126, y + 23]], 2.4, 150, 0, 1);
  }
  text(k, L.plate.labels[3] ?? "", ex, ey + 5 * 66 + 6, 11, 140, "left", 500);
  yield;

  // 2) index: postings (termo × documento) como faixas de barras finas (quadrante de cima à esquerda)
  const ix = 84;
  const iy = 150;
  text(k, L.plate.labels[5] ?? "", ix, iy - 26, 15, 225, "left", 700);
  text(k, L.plate.labels[0] ?? "", ix + 110, iy - 25, 11, 150, "left", 500);
  const rows = 14;
  for (let j = 0; j < rows; j++) {
    const y = iy + j * 22;
    fill(k, ix, y + 4, 22, 10, 90 + (j % 3) * 30);
    for (let i = 0; i < 52; i++) {
      const v = Math.pow(k.r(), 2.4);
      const h = 3 + v * 15;
      const x = ix + 32 + i * 6.4;
      if (v > 0.45) cell(k, x, y + 18 - h, 3.2, h);
      else fill(k, x, y + 18 - h, 3.2, h, 40 + v * 200);
    }
  }
  rect(k, ix - 10, iy - 8, 32 + 52 * 6.4 + 22, rows * 22 + 14, 2.2, 190);
  yield;

  // 3) rank: pontuação ordenada (quadrante de cima à direita)
  const rx = 640;
  const ry = 150;
  text(k, L.plate.labels[6] ?? "", rx, ry - 26, 15, 225, "left", 700);
  for (let i = 0; i < 13; i++) {
    const len = (1 - i / 15) * (230 + k.r() * 24);
    const y = ry + i * 23;
    text(k, `#${String(i + 1).padStart(2, "0")}`, rx + 22, y + 6, 10, 130, "right", 500);
    if (i < 3) {
      rect(k, rx + 30, y, len, 12, 1.6, 230);
      fill(k, rx + 33, y + 3, len - 6, 6, 160);
    } else fill(k, rx + 30, y, len, 12, 150 - i * 7);
    text(k, (0.97 - i * 0.061).toFixed(2), rx + 40 + len, y + 6, 10, 110, "left", 500);
  }
  rect(k, rx + 24, ry - 6, 8 + 3 * 0 + 300, 3 * 23 - 4, 1.2, 140, [4, 4]);
  yield;

  // 4) top-k: 3 blocos realçados (os blocos 3D ficam em cima) + orçamento de tokens
  const tx = 640;
  const ty = 620;
  text(k, L.plate.labels[1] ?? "", tx, ty - 26, 15, 225, "left", 700);
  const topk: [number, number][] = [];
  for (let i = 0; i < 3; i++) {
    const y = ty + i * 66;
    topk.push([tx + 120, y + 22]);
    rect(k, tx, y, 240, 44, 2.6, 235);
    for (let s2 = 0; s2 < 4; s2++) accent(k, tx + 12 + s2 * 56, y + 34, 44, 4, 210);
  }
  // orçamento: 36 segmentos, 30 cheios (≤ 350 tokens)
  for (let i = 0; i < 36; i++) fill(k, tx + i * 7.6, ty + 214, 5, 16, i < 30 ? 190 : 45);
  text(k, `${L.plate.labels[7] ?? ""} ${L.plate.labels[8] ?? ""}`, tx + 282, ty + 222, 13, 220, "left", 700);
  text(k, L.plate.labels[2] ?? "", tx, ty + 252, 11, 140, "left", 500);
  // vetor de embedding da consulta: espectro de barras claras
  for (let i = 0; i < 30; i++) {
    const h = 10 + Math.pow(k.r(), 1.3) * 58;
    fill(k, 648 + i * 10, 966 - h, 6, h, 150 + Math.min(100, h * 1.6));
  }
  yield;

  // trilhas entre as etapas (pulsos no canal G) e a subida final para o feixe
  const bus = (pts: [number, number][], p0: number, p1: number) => {
    for (const o of [-7, 0, 7]) {
      const q = pts.map(([x, y]) => [x + o, y + o] as [number, number]);
      if (o === 0) flow(k, q, 3.2, 190, p0, p1);
      else line(k, q, 1.2, 70);
    }
  };
  bus([[ex + 80, ey - 44], [ex + 80, iy + rows * 22 + 20]], 0, 0.25); // extract → index
  bus([[ix + 32 + 52 * 6.4 + 22, iy + 140], [rx - 14, iy + 140]], 0.25, 0.5); // index → rank
  bus([[rx + 150, ry + 13 * 23 + 8], [rx + 150, ty - 46]], 0.5, 0.75); // rank → top-k
  bus(route45([tx - 10, ty + 88], [C + 60, C + 60]), 0.75, 1); // top-k → feixe
  for (const [vx, vy] of [[ex + 80, ey - 44], [rx - 14, iy + 140], [rx + 150, ty - 46], [C + 60, C + 60]] as const) via(k, vx, vy, 7, 230);
  return { topk: topk.map(([x, y]) => [p2w(1024, x), p2w(1024, y)]), postings: [[p2w(1024, ix + 32 + 26 * 6.4), p2w(1024, iy + rows * 11)]] };
}

const BUILDERS = { agents, mcp, memory, rag } as const;

/**
 * Gera a textura de uma camada em passos curtos (cada `yield` é um ponto de corte, poucos
 * ms): quem chama decide quantos passos cabem em cada fatia de ociosidade.
 */
export function* plateSteps(i: number, L: StackLayer, size: number, font: string): Steps<PlateTex> {
  const k = makeCtx(size, 1000 + i * 77, font);
  yield;
  yield* base(k, L.index, L.plate.title, L.plate.sub);
  const points = yield* BUILDERS[L.id](k, L);
  return { canvas: k.c, points };
}

/**
 * Aba inclinada da borda ("Multi-Agent System"): só o nome, sem numeração (o "01..04" fica
 * nas etiquetas acionáveis da direita). Canais: R = nome, G = moldura e barra; o shader
 * pinta (nome #EEF0FF a 100 %, moldura ciano, fundo #0A0C16) e troca para lima quando a
 * camada acende. Gerada com folga de resolução (≈2× o tamanho na tela em DPR 2).
 */
export function tabCanvas(label: string, font: string): { canvas: HTMLCanvasElement; aspect: number } {
  const h = 128;
  const fs = 72;
  const c = document.createElement("canvas");
  const g0 = c.getContext("2d")!;
  g0.font = `700 ${fs}px ${font}`;
  const wLbl = g0.measureText(label).width;
  const w = Math.ceil(52 + wLbl + 40);
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgb(0,255,0)";
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, w - 3, h - 3);
  g.fillStyle = "rgb(0,255,0)";
  g.fillRect(16, 22, 8, h - 44);
  g.textBaseline = "middle";
  g.font = `700 ${fs}px ${font}`;
  g.fillStyle = "rgb(255,0,0)";
  g.fillText(label, 52, h / 2 + 4);
  return { canvas: c, aspect: w / h };
}

/** Atlas de glifos da chuva (branco; o shader colore). 16 × 2 células. */
export const GLYPHS = "0123456789abcdef<>{}[]/=:+*#01xz";
export function glyphAtlas(font: string): HTMLCanvasElement {
  const cw = 48;
  const ch = 64;
  const c = document.createElement("canvas");
  c.width = cw * 16;
  c.height = ch * 2;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff";
  g.font = `700 46px ${font}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let i = 0; i < 32; i++) g.fillText(GLYPHS[i]!, (i % 16) * cw + cw / 2, Math.floor(i / 16) * ch + ch / 2 + 2);
  return c;
}
