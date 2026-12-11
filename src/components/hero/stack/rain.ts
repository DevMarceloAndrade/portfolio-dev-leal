/**
 * Colunas de luz, chuva de dígitos (atlas de glifos instanciado) e o tronco lima do fluxo
 * aceso. Cada efeito sai em duas passadas que somam 1: uma sem teste de profundidade e
 * fraca (o vidro deixa ver o que está atrás) e outra com teste e forte (o que está livre
 * brilha inteiro). Assim o feixe "atravessa" as placas em vez de ficar colado por cima.
 */
import * as THREE from "three";
import { AZ, BEAMS, ELEV, GAP, HALF, NEAR, RAIN_ONLY, RAIN_TOP, RAIN_Y0, RAIN_Y1, SHAFTS, T, TALL, topY } from "./layers";

const RING_SIZE = 4.8;

const add = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const;

/** Uniformes globais do fluxo, compartilhados com as placas. */
export type FlowUniforms = {
  uTime: { value: number };
  /** 0..1: quanto o fluxo aceso está ligado. */
  uLitAmt: { value: number };
  /** Altura (mundo) até onde o fluxo desce: o topo da camada acesa. */
  uLitFloor: { value: number };
  /** Segundos desde que a camada acendeu (pulso único de ida e volta; 99 = sem pulso). */
  uLitT: { value: number };
  uIntro: { value: number };
  uCyan: { value: THREE.Color };
  uLime: { value: THREE.Color };
};

/** Deslocamento em xz do raio de visão a cada unidade que ele desce (cot(elev) · direção da câmera). */
const RAY = [Math.sin(AZ) / Math.tan(ELEV), Math.cos(AZ) / Math.tan(ELEV)] as const;

/**
 * Quanto um ponto da luz fica na frente do MIOLO de uma placa, visto da câmera (0..1). Segue
 * o raio de visão para baixo até a 1ª placa que ele encontra: 1 = sobre o desenho central
 * dela (ícone, barras, cilindro), 0 = sobre a borda, o vão ou o fundo. Feixes, halos e
 * dígitos recuam ali, e o motivo de cada placa fica nítido; a luz segue inteira nas bordas
 * e no vão entre as placas (lê como luz atravessando o vidro, não como ruído por cima dele).
 */
const OVER_CORE = /* glsl */ `
  float overCore(vec3 p, vec4 mids){
    for (int i = 0; i < 4; i++) {
      float h = p.y - (mids[i] + ${(T / 2).toFixed(3)});
      if (h > 0.0) {
        vec2 q = p.xz - h * vec2(${RAY[0].toFixed(4)}, ${RAY[1].toFixed(4)});
        float d = max(abs(q.x), abs(q.y));
        if (d < ${HALF.toFixed(2)}) return (1.0 - smoothstep(2.5, 3.9, d)) * smoothstep(0.0, 0.25, h);
      }
    }
    return 0.0;
  }
`;

const BEAM_VERT = /* glsl */ `
  varying vec2 vUv; varying float vY; varying vec2 vXZ;
  void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; vXZ = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const BEAM_FRAG = /* glsl */ `
  uniform float uTime; uniform float uLitAmt; uniform float uLitFloor; uniform float uIntro; uniform float uPass;
  uniform float uSeed; uniform float uW; uniform float uHot; uniform float uDir; uniform float uTop; uniform float uMain;
  uniform vec3 uCyan; uniform vec3 uLime; uniform vec4 uPlates;
  varying vec2 vUv; varying float vY; varying vec2 vXZ;
  ${OVER_CORE}
  void main(){
    float x = (vUv.x - 0.5) * 2.0;
    // na frente do miolo de uma placa a coluna recua (o fio do eixo, menos: é o caminho do fluxo)
    float clear = 1.0 - overCore(vec3(vXZ.x, vY, vXZ.y), uPlates) * (uMain > 0.5 ? 0.45 : 0.78);
    // nasce sob a placa 04 e some logo acima do teto da coluna
    float fade = smoothstep(${RAIN_Y0.toFixed(3)}, ${(RAIN_Y0 + 1.1).toFixed(3)}, vY) * (1.0 - smoothstep(uTop - ${(GAP * 0.38).toFixed(3)}, uTop, vY));
    // no cruzamento com o vidro o feixe perde força (não satura em mancha no bloom)
    vec4 dd = abs(vec4(vY) - uPlates);
    float slab = min(min(dd.x, dd.y), min(dd.z, dd.w));
    float glass = mix(0.42, 1.0, smoothstep(${(T * 0.5).toFixed(3)}, ${(T * 0.5 + 0.9).toFixed(3)}, slab));
    float dash = step(0.52, fract(vY * 1.6 - uTime * (0.55 + uSeed * 0.7) * uDir));
    float fl = 0.85 + 0.15 * sin(uTime * (2.0 + uSeed * 3.0) + uSeed * 40.0);
    // fluxo aceso: a coluna do eixo (feixe principal + os 4 vizinhos) vira lima inteira
    // acima da camada acesa, sem meio-tom verde-água; abaixo dela e nas bordas, o ciano recua
    float above = smoothstep(uLitFloor - 0.6, uLitFloor + 0.2, vY);
    float hot = uHot * uLitAmt * above;
    float cold = 1.0 - uLitAmt * (uHot > 0.5 ? (1.0 - above) * 0.7 + above * 0.25 : 0.6);
    vec3 c = mix(uCyan, uLime, hot);
    float I;
    if (uMain > 0.5) {
      // feixe principal: fios paralelos (não um bastão de luz): três fios finos, corpo baixo
      // e um halo mínimo; pulsos longos sobem (contexto ↑)
      float core = exp(-((x * 38.0) * (x * 38.0))) + (exp(-(((x - 0.2) * 52.0) * ((x - 0.2) * 52.0))) + exp(-(((x + 0.2) * 52.0) * ((x + 0.2) * 52.0)))) * 0.55
                 + (exp(-(((x - 0.42) * 64.0) * ((x - 0.42) * 64.0))) + exp(-(((x + 0.42) * 64.0) * ((x + 0.42) * 64.0)))) * 0.28;
      float body = exp(-x * x * 60.0);
      float halo = exp(-x * x * 9.0);
      float pulse = pow(max(fract(vY * 0.16 - uTime * 0.42), 0.0), 6.0);
      I = (core * (0.62 + pulse * 0.5) + body * (0.09 + pulse * 0.12) + halo * 0.035) * fl * fade * cold * glass;
      c = mix(c, mix(vec3(0.8, 0.98, 1.0), uLime, hot), core * 0.3);
    } else {
      // colunas de dados: fio claro + corpo tracejado (a energia se distribui pela placa)
      float core = exp(-x * x * 160.0) * 1.3 + exp(-x * x * 22.0) * 0.32 + exp(-x * x * 4.0) * 0.06;
      I = core * (0.45 + 0.75 * dash) * fl * uW * fade * cold * mix(0.6, 1.0, glass);
    }
    gl_FragColor = vec4(c * I * clear * uIntro * uPass, 0.0);
  }
`;

/**
 * Feixe volumétrico: núcleo de ~2 px quase branco (passa do limiar do bloom e acende) e halo
 * gaussiano largo (~24 px), que sobe acima da placa 01 e some num degradê longo. Os pulsos
 * sobem devagar (contexto ↑). No fluxo aceso, só o do eixo vira lima acima da camada acesa;
 * os outros recuam (o lima fica sozinho).
 */
const SHAFT_FRAG = /* glsl */ `
  uniform float uTime; uniform float uLitAmt; uniform float uLitFloor; uniform float uIntro; uniform float uPass;
  uniform float uSeed; uniform float uTop; uniform float uMain; uniform float uHalfW;
  uniform vec3 uCyan; uniform vec3 uLime; uniform vec4 uPlates;
  varying vec2 vUv; varying float vY; varying vec2 vXZ;
  ${OVER_CORE}
  void main(){
    float w = (vUv.x - 0.5) * 2.0 * uHalfW; // distância ao eixo, em mundo
    float clear = 1.0 - overCore(vec3(vXZ.x, vY, vXZ.y), uPlates) * (uMain > 0.5 ? 0.45 : 0.75);
    float fade = smoothstep(${RAIN_Y0.toFixed(3)}, ${(RAIN_Y0 + 1.6).toFixed(3)}, vY) * pow(max(1.0 - smoothstep(uTop - 4.2, uTop, vY), 0.0), 1.4);
    vec4 dd = abs(vec4(vY) - uPlates);
    float slab = min(min(dd.x, dd.y), min(dd.z, dd.w));
    float glass = mix(0.5, 1.0, smoothstep(${(T * 0.5).toFixed(3)}, ${(T * 0.5 + 0.7).toFixed(3)}, slab));
    float core = exp(-w * w * 900.0);
    // o do eixo tem halo curto (o miolo das placas não estoura); os de fora do eixo espalham
    float halo = (exp(-w * w * 5.5) * 0.13 + exp(-w * w * 26.0) * 0.14) * (uMain > 0.5 ? 0.55 : 1.0);
    float pulse = pow(max(fract(vY * 0.11 - uTime * (0.16 + uSeed * 0.1) + uSeed * 3.0), 0.0), 5.0);
    float fl = 0.9 + 0.1 * sin(uTime * (1.3 + uSeed) + uSeed * 20.0);
    float above = smoothstep(uLitFloor - 0.6, uLitFloor + 0.2, vY);
    float hot = uMain * uLitAmt * above;
    float cold = 1.0 - uLitAmt * (uMain > 0.5 ? (1.0 - above) * 0.6 : 0.55);
    vec3 c = mix(uCyan, uLime, hot);
    vec3 coreC = mix(vec3(0.78, 1.0, 1.0), mix(uLime, vec3(1.0), 0.25), hot);
    vec3 col = c * halo * (0.8 + pulse * 0.6) + coreC * core * (0.72 + pulse * 0.4);
    gl_FragColor = vec4(col * fl * fade * cold * glass * clear * uIntro * uPass, 0.0);
  }
`;

const TRUNK_FRAG = /* glsl */ `
  uniform float uTime; uniform float uLitAmt; uniform float uLitFloor; uniform float uLitT; uniform float uIntro; uniform float uPass;
  uniform vec3 uCyan; uniform vec3 uLime;
  varying vec2 vUv; varying float vY;
  void main(){
    if (uLitAmt < 0.002) discard;
    float x = (vUv.x - 0.5) * 2.0;
    float wide = exp(-x * x * 14.0) * 0.06;
    float hair = exp(-((x * 34.0) * (x * 34.0))) * 0.55 + exp(-(((x - 0.42) * 46.0) * ((x - 0.42) * 46.0))) * 0.3 + exp(-(((x + 0.42) * 46.0) * ((x + 0.42) * 46.0))) * 0.3;
    // a consulta entra pouco acima da placa 01 (agentes) e desce até a camada acesa
    float top = ${(topY(0) + GAP * 0.7).toFixed(3)};
    float on = smoothstep(uLitFloor - 0.35, uLitFloor + 0.1, vY) * (1.0 - smoothstep(top - 1.6, top, vY));
    // pacotes de consulta descendo (lima) e de contexto subindo (ciano claro, nos fios laterais)
    // pacote: cabeça curta e clara embaixo, rastro que esmaece para cima (lê como descida)
    float ph = fract((vY - uLitFloor) / 2.2 + uTime * 0.75);
    float down = smoothstep(0.0, 0.035, ph) * pow(max(1.0 - ph, 0.0), 5.0);
    float head = smoothstep(0.0, 0.03, ph) * (1.0 - smoothstep(0.03, 0.09, ph));
    float up = pow(max(fract((vY - uLitFloor) / 2.6 - uTime * 0.55), 0.0), 14.0);
    float pk = (down * 0.9 + head * 1.6) * exp(-x * x * 26.0);
    float pu = up * (exp(-(((x - 0.42) * 30.0) * ((x - 0.42) * 30.0))) + exp(-(((x + 0.42) * 30.0) * ((x + 0.42) * 30.0)))) * 0.9;
    // pulso único ao acender: a consulta desce da camada 01 até a acesa (0,7 s) e o contexto
    // volta subindo (0,7 s), em sincronia com o colchete CONSULTA ↓ · CONTEXTO ↑
    float span = max(top - 1.2 - uLitFloor, 0.5);
    float yd = top - 1.2 - span * clamp(uLitT / 0.7, 0.0, 1.0);
    float yu = uLitFloor + span * clamp((uLitT - 0.85) / 0.7, 0.0, 1.0);
    float bd = step(uLitT, 0.8) * exp(-(((vY - yd) * 2.2) * ((vY - yd) * 2.2)));
    float bu = step(0.85, uLitT) * step(uLitT, 1.6) * exp(-(((vY - yu) * 2.2) * ((vY - yu) * 2.2)));
    float burst = (bd * 1.5 + bu * 1.2) * exp(-x * x * 18.0);
    vec3 col = uLime * (wide + hair * 0.55 + pk + burst);
    col += mix(uCyan, vec3(1.0), 0.35) * pu;
    gl_FragColor = vec4(col * on * uLitAmt * uIntro * uPass, 0.0);
  }
`;

const RING_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RING_FRAG = /* glsl */ `
  uniform float uTime; uniform float uOn; uniform float uLand; uniform float uIntro; uniform vec3 uCyan; uniform vec3 uLime;
  varying vec2 vUv;
  void main(){
    // unidades de mundo: o quad tem ${RING_SIZE} de lado
    vec2 p = (vUv - 0.5) * ${RING_SIZE.toFixed(1)}; float r = length(p); float a = atan(p.y, p.x);
    float ring = smoothstep(0.05, 0.0, abs(r - 0.78));
    float dash = step(0.5, fract(a * 4.0 / 6.2831 * 6.0 + uTime * 0.35)) * smoothstep(0.04, 0.0, abs(r - 0.95));
    float inner = smoothstep(0.03, 0.0, abs(r - 0.5)) * 0.5;
    // pouso: ondas que abrem a partir do feixe e um clarão no ponto de chegada
    float land = 0.0;
    for (int k = 0; k < 3; k++) {
      float ph = fract(uTime * 0.7 + float(k) / 3.0);
      float rr = 0.4 + ph * 1.9;
      land += smoothstep(0.07, 0.0, abs(r - rr)) * (1.0 - ph) * (1.0 - ph);
    }
    float flash = exp(-r * r * 3.0) * (0.55 + 0.25 * sin(uTime * 5.0));
    vec3 c = mix(uCyan, uLime, uOn);
    float I = ring * (0.1 + uOn * 0.8) + dash * (0.06 + uOn * 0.9) + inner * (0.04 + uOn * 0.3) + (land * 1.1 + flash) * uLand;
    gl_FragColor = vec4(c * I * uIntro, 0.0);
  }
`;

const GLYPH_VERT = /* glsl */ `
  attribute vec3 aCol;   // x, z, seed
  attribute vec4 aMeta;  // speed, dir, period, hot
  attribute float aSlot; // y
  attribute float aTop;  // teto da coluna
  uniform float uTime; uniform float uSize; uniform float uLitAmt; uniform float uLitFloor; uniform float uIntro;
  uniform vec4 uPlates;  // y do meio de cada placa
  varying vec2 vUv; varying float vGlyph; varying float vI; varying float vHead; varying float vHot;
  float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
  ${OVER_CORE}
  void main(){
    float y = aSlot;
    float P = aMeta.z;
    float sp = aMeta.x * (1.0 + uLitAmt * aMeta.w * 1.6);
    float d = mod(uTime * sp + aCol.z * 40.0 - aMeta.y * y, P);
    float trail = P * 0.55;
    float v = d < trail ? pow(max(1.0 - d / trail, 0.0), 1.6) : 0.0;
    float head = step(d, 0.34);
    float base = step(0.55, h1(y * 7.13 + aCol.z * 91.0)) * 0.3;
    float fade = smoothstep(${RAIN_Y0.toFixed(3)}, ${(RAIN_Y0 + 0.9).toFixed(3)}, y) * (1.0 - smoothstep(aTop - ${(GAP * 0.38).toFixed(3)}, aTop, y));
    // dentro da espessura do vidro, o dígito some (profundidade)
    vec4 dd = abs(vec4(y) - uPlates);
    float slab = min(min(dd.x, dd.y), min(dd.z, dd.w));
    float glass = mix(0.18, 1.0, smoothstep(${(T * 0.5).toFixed(3)}, ${(T * 0.5 + 0.35).toFixed(3)}, slab));
    // aceso: as colunas frias perdem força e o lima das quentes lê sozinho no eixo
    // na frente do miolo de uma placa o dígito recua (o desenho dela fica limpo)
    float clear = 1.0 - overCore(vec3(aCol.x, y, aCol.y), uPlates) * 0.72;
    vI = max(v, base) * fade * glass * clear * uIntro * (1.0 - uLitAmt * 0.55 * (1.0 - aMeta.w));
    vHead = head * step(0.001, v);
    vHot = aMeta.w * uLitAmt * smoothstep(uLitFloor - 0.4, uLitFloor + 0.2, y);
    float rate = 1.5 + v * 9.0;
    vGlyph = floor(h1(y * 3.7 + aCol.z * 17.0 + floor(uTime * rate + aCol.z * 5.0)) * 32.0);
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(aCol.x, y, aCol.y, 1.0);
    mv.xy += position.xy * vec2(uSize * 0.75, uSize);
    gl_Position = projectionMatrix * mv;
  }
`;
const GLYPH_FRAG = /* glsl */ `
  uniform sampler2D uAtlas; uniform vec3 uCyan; uniform vec3 uLime; uniform float uPass;
  varying vec2 vUv; varying float vGlyph; varying float vI; varying float vHead; varying float vHot;
  void main(){
    if (vI < 0.02) discard;
    vec2 cell = vec2(mod(vGlyph, 16.0), floor(vGlyph / 16.0));
    vec2 uv = (cell + vec2(vUv.x, 1.0 - vUv.y)) / vec2(16.0, 2.0);
    float g = texture2D(uAtlas, uv).r;
    vec3 c = mix(uCyan, uLime, vHot);
    c = mix(c, vec3(0.92, 1.0, 1.0), vHead * 0.75);
    gl_FragColor = vec4(c * g * vI * (1.3 + vHead * 0.8) * uPass, 0.0);
  }
`;

export type RainOpts = { atlas: THREE.Texture; flow: FlowUniforms; plates: THREE.Vector4 };

/**
 * Monta feixes, tronco, anéis de cruzamento e chuva. Devolve os objetos (para a cena) e
 * os anéis por camada (o tronco acende o anel de cada placa que atravessa).
 */
export function buildRain(o: RainOpts) {
  const objects: THREE.Object3D[] = [];
  const H = RAIN_Y1 - RAIN_Y0;
  const rnd = (() => {
    let s = 91;
    return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  })();
  let setDensity: (d: number) => void = () => {};
  // atrás do vidro (passada sem teste de profundidade) a luz cai para ~1/4: o que a placa de
  // cima cobre não soma halo sobre halo no miolo da pilha
  const passA = { value: 0.24 };
  const passB = { value: 0.76 };

  // feixes: o 0 é o principal (sobe alto, halo largo); 1–3 os secundários; os demais, finos
  const topOf = (k: number) => (k === 0 || TALL.includes(k) ? RAIN_Y1 : RAIN_TOP);
  BEAMS.forEach(([x, z], k) => {
    const near = k < NEAR;
    const tall = TALL.includes(k);
    const top = topOf(k);
    const geo = new THREE.PlaneGeometry(k === 0 ? 2.0 : near ? 0.9 : tall ? 0.3 : 0.4, top - RAIN_Y0);
    const u = {
      ...o.flow,
      uSeed: { value: rnd() },
      // 1–4: as colunas secundárias carregam boa parte da energia (3–5 grupos, como na
      // referência); as finas das bordas vêm logo atrás
      uW: { value: k === 0 ? 1.0 : near ? 1.05 : tall ? 0.6 : 0.62 },
      uHot: { value: near ? 1 : 0 },
      uDir: { value: k % 3 === 0 ? -1 : 1 },
      uTop: { value: top },
      uMain: { value: k === 0 ? 1 : 0 },
    };
    for (const [pass, depthTest] of [
      [passA, false],
      [passB, true],
    ] as const) {
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, ...add, depthTest, uniforms: { ...u, uPass: pass, uPlates: { value: o.plates } } }));
      m.position.set(x, (RAIN_Y0 + top) / 2, z);
      m.rotation.y = AZ;
      m.renderOrder = 100;
      m.frustumCulled = false;
      objects.push(m);
    }
  });

  // feixes volumétricos (luz que sai acima da pilha)
  for (const [k, rise] of SHAFTS) {
    const [x, z] = BEAMS[k]!;
    const top = topY(0) + rise;
    const halfW = k === 0 ? 0.9 : 1.15;
    const geo = new THREE.PlaneGeometry(halfW * 2, top - RAIN_Y0);
    const u = { ...o.flow, uSeed: { value: rnd() }, uTop: { value: top }, uMain: { value: k === 0 ? 1 : 0 }, uHalfW: { value: halfW } };
    for (const [pass, depthTest] of [
      [passA, false],
      [passB, true],
    ] as const) {
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: BEAM_VERT, fragmentShader: SHAFT_FRAG, ...add, depthTest, uniforms: { ...u, uPass: pass, uPlates: { value: o.plates } } }));
      m.position.set(x, (RAIN_Y0 + top) / 2, z);
      m.rotation.y = AZ;
      m.renderOrder = 99;
      m.frustumCulled = false;
      objects.push(m);
    }
  }

  // tronco lima (só aceso)
  {
    const geo = new THREE.PlaneGeometry(1.5, H);
    for (const [pass, depthTest] of [
      [passA, false],
      [passB, true],
    ] as const) {
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: BEAM_VERT, fragmentShader: TRUNK_FRAG, ...add, depthTest, uniforms: { ...o.flow, uPass: pass } }));
      m.position.set(0, (RAIN_Y0 + RAIN_Y1) / 2, 0);
      m.rotation.y = AZ;
      m.renderOrder = 102;
      m.frustumCulled = false;
      objects.push(m);
    }
  }

  // anéis tracejados onde o tronco cruza cada placa; na camada acesa, as ondas de pouso
  const rings: { value: number }[] = [];
  const lands: { value: number }[] = [];
  const ringMeshes: THREE.Mesh[] = [];
  {
    const geo = new THREE.PlaneGeometry(RING_SIZE, RING_SIZE);
    for (let i = 0; i < 4; i++) {
      const on = { value: 0 };
      const land = { value: 0 };
      rings.push(on);
      lands.push(land);
      const m = new THREE.Mesh(
        geo,
        new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, ...add, uniforms: { uTime: o.flow.uTime, uIntro: o.flow.uIntro, uCyan: o.flow.uCyan, uLime: o.flow.uLime, uOn: on, uLand: land } }),
      );
      ringMeshes.push(m);
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, topY(i) + 0.012, 0);
      m.renderOrder = (4 - i) * 10 + 5;
      m.userData.layer = i;
      objects.push(m);
    }
  }

  // chuva de dígitos
  {
    const cols: [number, number, boolean, number][] = [
      ...BEAMS.map(([x, z], k) => [x, z, k < NEAR, topOf(k)] as [number, number, boolean, number]),
      ...RAIN_ONLY.map(([x, z]) => [x, z, false, RAIN_TOP] as [number, number, boolean, number]),
    ];
    // cada coluna ganha um limiar: as dos feixes perto do eixo ficam sempre (0); as só de
    // dígitos perto do eixo têm o limiar esticado (≈ 60 % ficam: o miolo não vira um bastão);
    // nas bordas, a densidade do aparelho decide. Ordenadas pelo limiar, qualquer densidade é
    // um prefixo do buffer: trocar de modo só muda instanceCount.
    const ranked = cols
      .map((c, i) => ({ c, r: i < NEAR ? 0 : Math.hypot(c[0], c[1]) < 1.6 ? rnd() / 0.6 : rnd() }))
      .sort((a, b) => a.r - b.r);
    const step = 0.3;
    const slots: number[] = [];
    const col: number[] = [];
    const meta: number[] = [];
    const tops: number[] = [];
    const ends: { r: number; n: number }[] = [];
    for (const {
      c: [x, z, hot, top],
      r,
    } of ranked) {
      const seed = rnd();
      const dir = rnd() < 0.62 ? 1 : -1; // maioria sobe (contexto ↑), algumas descem
      const speed = 1.2 + rnd() * 1.6;
      const period = 3.2 + rnd() * 3.4;
      const jx = (rnd() - 0.5) * 0.08;
      for (let y = RAIN_Y0 + rnd() * step; y < top; y += step) {
        slots.push(y);
        tops.push(top);
        col.push(x + jx, z - jx, seed);
        meta.push(speed, dir, period, hot ? 1 : 0);
      }
      ends.push({ r, n: slots.length });
    }
    const base = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.setAttribute("position", base.getAttribute("position"));
    geo.setAttribute("uv", base.getAttribute("uv"));
    geo.setAttribute("aCol", new THREE.InstancedBufferAttribute(new Float32Array(col), 3));
    geo.setAttribute("aMeta", new THREE.InstancedBufferAttribute(new Float32Array(meta), 4));
    geo.setAttribute("aSlot", new THREE.InstancedBufferAttribute(new Float32Array(slots), 1));
    geo.setAttribute("aTop", new THREE.InstancedBufferAttribute(new Float32Array(tops), 1));
    geo.instanceCount = slots.length;
    setDensity = (d: number) => {
      let n = 0;
      for (const e of ends) if (e.r < d) n = e.n;
      geo.instanceCount = n;
    };
    const size = { value: 0.3 };
    for (const [pass, depthTest] of [
      [passA, false],
      [passB, true],
    ] as const) {
      const m = new THREE.Mesh(
        geo,
        new THREE.ShaderMaterial({
          vertexShader: GLYPH_VERT,
          fragmentShader: GLYPH_FRAG,
          ...add,
          depthTest,
          uniforms: { ...o.flow, uPass: pass, uSize: size, uAtlas: { value: o.atlas }, uPlates: { value: o.plates } },
        }),
      );
      m.renderOrder = 101;
      m.frustumCulled = false;
      objects.push(m);
    }
  }

  return { objects, rings, lands, ringMeshes, setDensity: (d: number) => setDensity(d) };
}
