/**
 * Planta técnica atrás da Pilha Arquitetural Isométrica: a mesma câmera ortográfica e o
 * mesmo enquadramento da cena (layers.ts), então a grade continua a perspectiva das placas
 * (as arestas da placa 01 caem nas linhas principais), e a cota, os eixos e os níveis medem
 * a pilha de verdade. Sem three.js e sem DOM.
 *
 * Duas saídas:
 * - `planSvg`: a grade e os eixos (a parte repetitiva, ~70 % do desenho), num SVG estático
 *   servido como arquivo (src/app/hero/plan-*.svg): entra por CSS, em cache, fora do HTML
 *   e do payload RSC;
 * - `blueprint`: o resto (cota, sombra de contato, trilha, régua de níveis, rótulos), que o
 *   servidor desenha no HTML porque acende com a camada da pilha.
 *
 * Unidades do desenho: 1000 = largura do palco (.view); o y segue a mesma escala (o palco
 * tem 1000 / aspect de altura). A caixa do desenho passa das bordas do palco (a seção do
 * hero corta o excesso) para a grade cobrir o vazio em volta da pilha.
 */
import { ELEV, fitFrame, FRAMES, GAP, HALF, LAYER_IDS, project, T, topY, type StageMode } from "./layers";

type P = readonly [number, number];

/** Retângulo do desenho em unidades do palco (x0, y0, largura, altura), por modo. */
const BOX: Record<StageMode, { x0: number; y0: number; x1: number; y1: number }> = {
  // desktop: do começo do palco (à esquerda a máscara já apagou tudo; no tablet a folga
  // cobre a margem da página) até além da borda da tela, de baixo do header ao pé do hero
  wide: { x0: -250, y0: -300, x1: 1420, y1: 1300 },
  // celular: o palco tem a largura da tela; a grade começa no topo dele
  narrow: { x0: -80, y0: -60, x1: 1080, y1: 1660 },
};

/**
 * Raios da máscara e faixa do lado do texto (em % da caixa do desenho); recebe a borda
 * esquerda do palco. Modo wide: a grade só nasce 6 % da caixa (≈ 0,1 palco, ≥ 60 px) depois
 * da borda do palco e chega ao pleno 14 % adiante, então o fim do "Leal" (que passa sobre o
 * céu do palco) fica com uma calha limpa em vez de traços da grade rentes à letra.
 */
const MASK: Record<StageMode, (stageL: number) => { rx: number; ry: number; fade0: number; fade1: number }> = {
  wide: (l) => ({ rx: 75, ry: 70, fade0: r1(l + 6), fade1: r1(l + 20) }),
  narrow: () => ({ rx: 85, ry: 56, fade0: 0, fade1: 0 }),
};

/** Lado da célula da grade (mundo) e passo das linhas principais (uma placa = 4 células). */
const CELL = 2.5;
const MAJOR = 10;

/**
 * Plano da trilha: a altura em que a grade de Y0 (topo da placa 01), vista de cima, cai
 * de novo em linhas da grade (60 unidades de x + z = 12 células em x e em z). Fica dentro
 * da espessura da placa 04: a trilha corre numa linha menor da grade e entra na laje.
 */
const TRAIL_DY = (60 * Math.sin(ELEV) * Math.SQRT1_2) / Math.cos(ELEV);

/**
 * Trilha de entrada (x, z no plano da trilha): do nó `docs/` (os documentos que o RAG
 * indexa) até o meio da aresta de trás da placa 04, pelo vão entre as etiquetas 03 e 04.
 */
const TRAIL: Record<StageMode, readonly P[]> = {
  wide: [
    [0, -12.5],
    [0, -5],
  ],
  // celular: mais curta (o nó e o rótulo ficam dentro da tela, à esquerda da régua)
  narrow: [
    [0, -10],
    [0, -5],
  ],
};

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Recorta o segmento a–b no retângulo (Liang–Barsky); null se ficar fora. */
function clip(a: P, b: P, x0: number, y0: number, x1: number, y1: number): [P, P] | null {
  let t0 = 0;
  let t1 = 1;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const tests: [number, number][] = [
    [-dx, a[0] - x0],
    [dx, x1 - a[0]],
    [-dy, a[1] - y0],
    [dy, y1 - a[1]],
  ];
  for (const [p, q] of tests) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return null;
  }
  return [
    [a[0] + t0 * dx, a[1] + t0 * dy],
    [a[0] + t1 * dx, a[1] + t1 * dy],
  ];
}

/** Projeção do modo em unidades do desenho (1000 = largura do palco). */
function projector(mode: StageMode) {
  const fit = fitFrame(mode);
  const H = 1000 / FRAMES[mode].aspect;
  return (x: number, y: number, z: number): P => {
    const [fx, fy] = project(fit, x, y, z);
    return [fx * 1000, fy * H];
  };
}

/* -------------------------------------------------------------- grade (arquivo SVG) */

/** Alfa dos traços da grade: linhas menores, principais e eixos. */
export type PlanAlpha = readonly [minor: number, major: number, axes: number];

/** Atrás da pilha: o vidro aceso das placas dá o contraste, a grade fica baixa. */
export const PLAN_ALPHA: PlanAlpha = [0.1, 0.24, 0.34];

/**
 * A grade e os eixos num SVG autônomo (viewBox = caixa do desenho, esticado nela pelo CSS).
 * Traços de 1 px que não escalam (vector-effect), nas cores da casa.
 */
export function planSvg(mode: StageMode, alpha: PlanAlpha = PLAN_ALPHA): string {
  const box = BOX[mode];
  const pt = projector(mode);
  // plano da grade: o topo da placa 01 (as arestas dela caem nas linhas principais)
  const Y0 = topY(0);
  // inteiros e o 2º ponto relativo (l): 1 unidade < 0,8 px em qualquer tela
  const seg = (a: P, b: P) => {
    const c = clip(a, b, box.x0, box.y0, box.x1, box.y1);
    if (!c) return "";
    const x = Math.round(c[0][0]);
    const y = Math.round(c[0][1]);
    return `M${x} ${y}l${Math.round(c[1][0]) - x} ${Math.round(c[1][1]) - y}`;
  };
  // linhas ao longo de x (z constante) e de z (x constante), longas o bastante para
  // atravessar a caixa inteira (câmera ortográfica: o chão infinito cobre a tela)
  const R = 140;
  let minor = "";
  let major = "";
  for (let k = -R; k <= R; k += CELL) {
    const isMajor = Math.abs(((k - HALF) % MAJOR) + MAJOR) % MAJOR < 1e-6;
    const a = seg(pt(-R, Y0, k), pt(R, Y0, k));
    const b = seg(pt(k, Y0, -R), pt(k, Y0, R));
    if (isMajor) major += a + b;
    else minor += a + b;
  }
  // eixos pelo centro da pilha (traço-ponto, como linha de centro)
  const axes = seg(pt(-R, Y0, 0), pt(R, Y0, 0)) + seg(pt(0, Y0, -R), pt(0, Y0, R));
  const W = box.x1 - box.x0;
  const Hb = box.y1 - box.y0;
  const stroke = "fill:none;stroke-width:1px;vector-effect:non-scaling-stroke";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x0} ${box.y0} ${W} ${Hb}" preserveAspectRatio="none">` +
    `<style>path{${stroke}}.n{stroke:rgb(127 233 255/${alpha[0]})}.j{stroke:rgb(127 233 255/${alpha[1]})}.a{stroke:rgb(127 233 255/${alpha[2]});stroke-dasharray:18 4 2 4}</style>` +
    `<path class="n" d="${minor}"/><path class="j" d="${major}"/><path class="a" d="${axes}"/></svg>`
  );
}

/* ------------------------------------------------------------ o resto (no HTML) */

export type BlueprintLabel = {
  text: string;
  /** Posição do ponto de ancoragem, em % da caixa do desenho. */
  x: number;
  y: number;
  /** Plano do rótulo: no chão ao longo de x, de −z, numa parede (vertical) ou reto na tela. */
  plane: "x" | "z" | "wall" | "screen";
  /** Ancoragem horizontal do texto. */
  align: "start" | "middle" | "end";
  kind: "axis" | "dim" | "level" | "note" | "map" | "node";
  /** Camada do nível (acende junto com a camada da pilha). */
  layer?: string;
};

export type Blueprint = {
  viewBox: string;
  /** Caixa do desenho em % da largura do palco (left, top via translate, width). */
  left: number;
  top: number;
  width: number;
  aspect: number;
  /** Topo da caixa em frações da largura do palco (máscara do header, em CSS). */
  y0: number;
  /** Centro da pilha e raios da máscara, em % da caixa do desenho. */
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** Faixa (em % da caixa) onde a grade nasce do lado do texto. */
  fade0: number;
  fade1: number;
  /** Topo do palco, em % da altura da caixa (tablet/celular: a grade não sobe no texto). */
  stageTop: number;
  dim: string;
  dimTicks: string;
  /** Sombra de contato sob a placa 04 (elipse no chão). */
  shadow: { cx: number; cy: number; rx: number; ry: number };
  /** Trilha de entrada até a base e o losango do nó. */
  trail: string;
  node: string;
  levels: { d: string; layer: string }[];
  levelRule: string;
  marks: string;
  /** Pulso da régua de níveis (em % da caixa): x e o trecho entre o nível 01 e o 04. */
  pulse: { x: number; y0: number; y1: number };
  /** Rótulos sob a máscara (cota, eixos, nota do mapa, nó) e os da régua (sem máscara). */
  labels: BlueprintLabel[];
  ruleLabels: BlueprintLabel[];
};

export function blueprint(mode: StageMode, lang: "pt" | "en", mapNote: string): Blueprint {
  const box = BOX[mode];
  const pt = projector(mode);
  const Y0 = topY(0);
  const line = (a: P, b: P) => `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;

  // cota do lado da placa (10,00) na aresta de trás à direita (z = −5), afastada em −z
  const DZ = -HALF - 2.6;
  const d0 = pt(-HALF, Y0, DZ);
  const d1 = pt(HALF, Y0, DZ);
  const dim =
    line(pt(-HALF, Y0, -HALF - 0.6), pt(-HALF, Y0, DZ - 0.7)) +
    line(pt(HALF, Y0, -HALF - 0.6), pt(HALF, Y0, DZ - 0.7)) +
    line(d0, d1);
  // traços de arquitetura nas pontas da cota (a 45° no plano: verticais na tela)
  const tick = (x: number) => line(pt(x - 0.5, Y0, DZ - 0.5), pt(x + 0.5, Y0, DZ + 0.5));
  const dimTicks = tick(-HALF) + tick(HALF);

  // sombra de contato: um círculo no chão, logo abaixo da laje da placa 04 (elipse 2:1)
  const floor = topY(3) - T - 0.25;
  const sc = pt(0, floor, 0);
  const SR = 8.4;
  const sx = pt(SR * Math.SQRT1_2, floor, -SR * Math.SQRT1_2);
  const sy = pt(SR * Math.SQRT1_2, floor, SR * Math.SQRT1_2);
  const shadow = { cx: r1(sc[0]), cy: r1(sc[1]), rx: r1(sx[0] - sc[0]), ry: r1(sy[1] - sc[1]) };

  // trilha: no plano em que ela cai numa linha da grade, até a laje da placa 04
  const Yt = Y0 - TRAIL_DY;
  const tp = TRAIL[mode].map(([x, z]) => pt(x, Yt, z));
  const trail = tp.map((p, i) => `${i ? "L" : "M"}${r1(p[0])} ${r1(p[1])}`).join("");
  const [nx, nz] = TRAIL[mode][0]!;
  // losango do nó: um quadrado do plano (vértices na frente, à direita, atrás, à esquerda)
  const ND = 0.6;
  const q = (dx: number, dz: number) => pt(nx + dx, Yt, nz + dz);
  const node = [q(ND, ND), q(ND, -ND), q(-ND, -ND), q(-ND, ND)].map((p, i) => `${i ? "L" : "M"}${r1(p[0])} ${r1(p[1])}`).join("") + "Z";

  // régua de níveis à direita das etiquetas: um traço por placa, alinhado à guia dela
  // (celular: rente à borda da tela, com os números do lado de dentro)
  const LX = mode === "wide" ? 975 : 968;
  const levels = LAYER_IDS.map((id, i) => {
    const y = pt(HALF, topY(i) - T / 2, -HALF)[1];
    return { d: `M${LX - 14} ${r1(y)}H${LX + 6}`, layer: id, y };
  });
  const top = levels[0]!.y;
  const bot = levels[3]!.y;
  // traços menores a cada unidade de mundo entre as placas
  const step = pt(HALF, topY(0) - 1, -HALF)[1] - pt(HALF, topY(0), -HALF)[1];
  let ruleTicks = "";
  for (let y = top; y <= bot + 0.1; y += step) ruleTicks += `M${LX - 5} ${r1(y)}H${LX}`;
  const levelRule = `M${LX} ${r1(top - 18)}V${r1(bot + 18)}` + ruleTicks;

  // marca de registro no alto da régua de níveis (a origem dela), ligada à régua
  const mx = LX;
  const my = r1(top - 70);
  const rr = 9;
  const marks =
    `M${mx - 18} ${my}H${mx + 18}M${mx} ${my - 18}V${my + 18}` +
    `M${mx + rr} ${my}A${rr} ${rr} 0 1 0 ${mx - rr} ${my}A${rr} ${rr} 0 1 0 ${mx + rr} ${my}` +
    `M${mx} ${r1(top - 18)}V${my + rr}`;

  // rótulos (em % da caixa do desenho)
  const W = box.x1 - box.x0;
  const Hb = box.y1 - box.y0;
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const pc = (p: P): [number, number] => [r2(((p[0] - box.x0) / W) * 100), r2(((p[1] - box.y0) / Hb) * 100)];
  const labels: BlueprintLabel[] = [];
  const mid = pt(0, Y0, DZ - 0.75);
  labels.push({ text: "10.00", x: pc(mid)[0], y: pc(mid)[1], plane: "x", align: "middle", kind: "dim" });
  // números do eixo −z (para o alto, à direita: o céu vazio da pilha)
  for (const z of [-20, -30, -40]) {
    const p = pt(0.5, Y0, z);
    labels.push({ text: String(-z), x: pc(p)[0], y: pc(p)[1], plane: "z", align: "start", kind: "axis" });
  }
  const zEnd = pt(0.5, Y0, -50);
  labels.push({ text: "−z", x: pc(zEnd)[0], y: pc(zEnd)[1], plane: "z", align: "start", kind: "axis" });
  // números do eixo +x (para baixo, à direita, abaixo das etiquetas)
  for (const x of [20, 30]) {
    const p = pt(x, Y0, -0.5);
    labels.push({ text: String(x), x: pc(p)[0], y: pc(p)[1], plane: "x", align: "middle", kind: "axis" });
  }
  // nota do mapa de código (os números do índice), no chão do céu acima da etiqueta 01,
  // depois da ponta da cota, correndo ao longo de −z como os números do eixo
  if (mode === "wide") {
    const m = pt(5.6, Y0, -9.6);
    labels.push({ text: mapNote, x: pc(m)[0], y: pc(m)[1], plane: "z", align: "start", kind: "map" });
  }
  // o nó da trilha: o diretório que alimenta o RAG (no celular só o losango: o rótulo
  // cairia na régua de níveis, rente à borda da tela)
  if (mode === "wide") {
    const nl = pt(nx + 1.1, Yt, nz - 0.4);
    labels.push({ text: "docs/", x: pc(nl)[0], y: pc(nl)[1], plane: "z", align: "start", kind: "node" });
  }

  // níveis: cota de cada placa a partir do topo da placa 04
  const ruleLabels: BlueprintLabel[] = LAYER_IDS.map((id, i) => {
    const el = (3 - i) * GAP;
    const p: P = mode === "wide" ? [LX + 9, levels[i]!.y] : [LX - 18, levels[i]!.y];
    return { text: `${el.toFixed(1)}`, x: pc(p)[0], y: pc(p)[1], plane: "screen", align: mode === "wide" ? "start" : "end", kind: "level", layer: id };
  });
  // nota da folha, ao pé da régua de níveis (no celular a placa 04 ocupa a largura toda)
  if (mode === "wide") {
    const note: P = [LX + 6, bot + 60];
    ruleLabels.push({
      text: lang === "pt" ? "planta · iso 30°/45° · orto" : "plan · iso 30°/45° · ortho",
      x: pc(note)[0],
      y: pc(note)[1],
      plane: "screen",
      align: "end",
      kind: "note",
    });
  }

  // rótulo fora da caixa não tem grade em volta: fica de fora
  const inside = (l: BlueprintLabel) => l.x >= 0 && l.x <= 100 && l.y >= 0 && l.y <= 100;

  const c = pt(0, (topY(0) + topY(3)) / 2, 0);
  const cc = pc(c);
  const pTop = pc([LX, top]);
  const pBot = pc([LX, bot]);
  return {
    viewBox: `${box.x0} ${box.y0} ${W} ${Hb}`,
    left: box.x0 / 10,
    top: Math.round((box.y0 / Hb) * 10000) / 100,
    width: W / 10,
    aspect: Math.round((W / Hb) * 1e4) / 1e4,
    y0: box.y0 / 1000,
    cx: cc[0],
    cy: cc[1],
    ...MASK[mode]((-box.x0 / W) * 100),
    stageTop: r1((-box.y0 / Hb) * 100),
    dim,
    dimTicks,
    shadow,
    trail,
    node,
    levels: levels.map(({ d, layer }) => ({ d, layer })),
    levelRule,
    marks,
    pulse: { x: pTop[0], y0: pTop[1], y1: pBot[1] },
    labels: labels.filter(inside),
    ruleLabels: ruleLabels.filter(inside),
  };
}
